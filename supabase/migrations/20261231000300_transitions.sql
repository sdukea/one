-- State transitions. Each function is one transaction.
-- SECURITY DEFINER lets them write columns the caller cannot, so each one must
-- establish identity from auth.uid() and never from an argument.
--
-- Error codes:  ONE01 already has an active commitment   ONE02 not active
--               ONE03 not found (or not yours)           ONE04 milestones remain
--               ONE05 invalid input                      ONE06 not signed in

create function public.require_user() returns uuid
language plpgsql stable set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'Sign in first.' using errcode = 'ONE06'; end if;
  return v;
end $$;

-- Locks the caller's commitment row and asserts it is active. Not callable by clients.
create function public.lock_active_commitment(p_id uuid) returns public.commitments
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public.require_user();
  v_row public.commitments;
begin
  select * into v_row from public.commitments where id = p_id and user_id = v_uid for update;
  if not found then raise exception 'Project not found.' using errcode = 'ONE03'; end if;
  if v_row.status <> 'active' then
    raise exception 'This project is no longer active.' using errcode = 'ONE02';
  end if;
  return v_row;
end $$;

create function public.record_reflection(
  p_commitment public.commitments, p_kind public.reflection_kind,
  p_reason public.leave_reason, p_explanation text, p_reflection text
) returns void
language sql security definer set search_path = '' as $$
  insert into public.commitment_reflections
    (commitment_id, user_id, kind, reason, explanation, reflection, milestones_done, milestones_total)
  select p_commitment.id, p_commitment.user_id, p_kind, p_reason,
         coalesce(p_explanation, ''), coalesce(p_reflection, ''),
         count(*) filter (where completed_at is not null), count(*)
  from public.milestones where commitment_id = p_commitment.id
$$;

-- p_id is generated when the form is rendered, which makes a double submit or a
-- network retry idempotent: the second call finds the first call's row.
create function public.create_commitment(
  p_id uuid, p_title text, p_description text, p_problem text, p_reason text,
  p_definition_of_done text, p_target_date date, p_next_step text,
  p_milestones text[], p_idea_id uuid default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public.require_user();
  v_constraint text;
begin
  if exists (select 1 from public.commitments where id = p_id and user_id = v_uid) then
    return p_id;
  end if;
  if coalesce(cardinality(p_milestones), 0) not between 1 and 30 then
    raise exception 'Add between 1 and 30 milestones.' using errcode = 'ONE05';
  end if;

  begin
    insert into public.commitments
      (id, user_id, title, description, problem, reason, definition_of_done,
       original_definition_of_done, target_date, next_step)
    values
      (p_id, v_uid, btrim(p_title), coalesce(p_description, ''), coalesce(p_problem, ''), btrim(p_reason),
       btrim(p_definition_of_done), btrim(p_definition_of_done), p_target_date, coalesce(p_next_step, ''));
  exception when unique_violation then
    get stacked diagnostics v_constraint = constraint_name;
    -- A concurrent retry with the same id won the race: same outcome, not an error.
    if exists (select 1 from public.commitments where id = p_id and user_id = v_uid) then
      return p_id;
    end if;
    if v_constraint = 'one_active_commitment_per_user' then
      raise exception 'You already have an active commitment.' using errcode = 'ONE01';
    end if;
    raise;
  end;

  insert into public.milestones (commitment_id, user_id, title, position)
  select p_id, v_uid, btrim(m.title), m.ord - 1
  from unnest(p_milestones) with ordinality as m (title, ord);

  if p_idea_id is not null then
    update public.ideas set promoted_commitment_id = p_id
    where id = p_idea_id and user_id = v_uid and promoted_commitment_id is null;
    if not found then raise exception 'Idea not found.' using errcode = 'ONE03'; end if;
  end if;
  return p_id;
end $$;

create function public.add_milestone(p_commitment_id uuid, p_title text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_c public.commitments := public.lock_active_commitment(p_commitment_id);
  v_id uuid;
begin
  if (select count(*) from public.milestones where commitment_id = v_c.id) >= 30 then
    raise exception 'A project can have at most 30 milestones.' using errcode = 'ONE05';
  end if;
  insert into public.milestones (commitment_id, user_id, title, position)
  select v_c.id, v_c.user_id, btrim(p_title), coalesce(max(position) + 1, 0)
  from public.milestones where commitment_id = v_c.id
  returning id into v_id;
  return v_id;
end $$;

-- Completing twice keeps the first timestamp, so retries are harmless.
create function public.set_milestone_done(p_milestone_id uuid, p_done boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public.require_user();
  v_commitment uuid;
begin
  select commitment_id into v_commitment from public.milestones
  where id = p_milestone_id and user_id = v_uid;
  if not found then raise exception 'Milestone not found.' using errcode = 'ONE03'; end if;
  perform public.lock_active_commitment(v_commitment);
  update public.milestones
  set completed_at = case when p_done then coalesce(completed_at, now()) end
  where id = p_milestone_id;
end $$;

create function public.reorder_milestones(p_commitment_id uuid, p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_c public.commitments := public.lock_active_commitment(p_commitment_id);
begin
  -- The list must be exactly the current set: no strangers, omissions or duplicates.
  if (select array_agg(id order by id) from public.milestones where commitment_id = v_c.id)
     is distinct from (select array_agg(x order by x) from unnest(p_ids) as x) then
    raise exception 'The milestones changed. Reload and try again.' using errcode = 'ONE05';
  end if;
  update public.milestones m set position = o.ord - 1
  from unnest(p_ids) with ordinality as o (id, ord)
  where m.id = o.id and m.position <> o.ord - 1;
end $$;

create function public.log_progress(
  p_commitment_id uuid, p_worked_on text, p_accomplished text, p_next_step text, p_blocker text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_c public.commitments := public.lock_active_commitment(p_commitment_id);
  v_id uuid;
begin
  insert into public.progress_entries
    (commitment_id, user_id, worked_on, accomplished, next_step, blocker)
  values (v_c.id, v_c.user_id, coalesce(btrim(p_worked_on), ''), coalesce(btrim(p_accomplished), ''),
          coalesce(btrim(p_next_step), ''), coalesce(btrim(p_blocker), ''))
  returning id into v_id;
  if btrim(coalesce(p_next_step, '')) <> '' then
    update public.commitments set next_step = btrim(p_next_step) where id = v_c.id;
  end if;
  return v_id;
end $$;

create function public.sleep_on_leaving(p_commitment_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_c public.commitments := public.lock_active_commitment(p_commitment_id);
begin
  update public.commitments set leave_considered_at = now() where id = v_c.id;
end $$;

create function public.stay_with_commitment(
  p_commitment_id uuid, p_reason public.leave_reason default null, p_explanation text default ''
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_c public.commitments := public.lock_active_commitment(p_commitment_id);
begin
  perform public.record_reflection(v_c, 'stayed', p_reason, p_explanation, '');
  update public.commitments set leave_considered_at = null where id = v_c.id;
end $$;

create function public.leave_commitment(
  p_commitment_id uuid, p_outcome public.commitment_status,
  p_reason public.leave_reason, p_explanation text, p_reflection text
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_c public.commitments := public.lock_active_commitment(p_commitment_id);
begin
  if p_outcome is null or p_outcome not in ('paused', 'abandoned') then
    raise exception 'Choose to pause or abandon.' using errcode = 'ONE05';
  end if;
  perform public.record_reflection(v_c, p_outcome::text::public.reflection_kind, p_reason, p_explanation, p_reflection);
  update public.commitments
  set status = p_outcome, ended_at = now(), leave_considered_at = null
  where id = v_c.id;
end $$;

create function public.resume_commitment(p_commitment_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public.require_user();
  v_c public.commitments;
begin
  select * into v_c from public.commitments
  where id = p_commitment_id and user_id = v_uid for update;
  if not found then raise exception 'Project not found.' using errcode = 'ONE03'; end if;
  if v_c.status = 'active' then return; end if;
  if v_c.status <> 'paused' then
    raise exception 'Only a paused project can be resumed.' using errcode = 'ONE05';
  end if;
  begin
    update public.commitments set status = 'active', ended_at = null where id = v_c.id;
  exception when unique_violation then
    raise exception 'You already have an active commitment.' using errcode = 'ONE01';
  end;
  perform public.record_reflection(v_c, 'resumed', null, '', '');
end $$;

create function public.ship_commitment(
  p_commitment_id uuid, p_deployment_url text, p_repository_url text,
  p_release_notes text, p_accomplished text, p_learned text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public.require_user();
  v_c public.commitments;
  v_id uuid;
  v_done integer;
  v_total integer;
begin
  select * into v_c from public.commitments
  where id = p_commitment_id and user_id = v_uid for update;
  if not found then raise exception 'Project not found.' using errcode = 'ONE03'; end if;

  -- Already shipped: return the existing record so a retry is a no-op.
  if v_c.status = 'shipped' then
    select id into v_id from public.shipping_records where commitment_id = v_c.id;
    return v_id;
  end if;
  if v_c.status <> 'active' then
    raise exception 'This project is no longer active.' using errcode = 'ONE02';
  end if;

  select count(*) filter (where completed_at is not null), count(*) into v_done, v_total
  from public.milestones where commitment_id = v_c.id;
  if v_total = 0 or v_done < v_total then
    raise exception 'Finish every milestone before shipping.' using errcode = 'ONE04';
  end if;

  insert into public.shipping_records
    (commitment_id, user_id, title, description, definition_of_done, milestones_total,
     deployment_url, repository_url, release_notes, accomplished, learned, started_at)
  values
    (v_c.id, v_uid, v_c.title, v_c.description, v_c.definition_of_done, v_total,
     nullif(p_deployment_url, ''), nullif(p_repository_url, ''), coalesce(p_release_notes, ''),
     p_accomplished, coalesce(p_learned, ''), v_c.started_at)
  returning id into v_id;

  perform public.record_reflection(v_c, 'shipped', null, '', coalesce(p_learned, ''));
  update public.commitments
  set status = 'shipped', ended_at = now(), leave_considered_at = null where id = v_c.id;
  return v_id;
end $$;

-- ---------------------------------------------------------- weekly reviews
create function public.current_week_start() returns date
language sql stable security definer set search_path = '' as $$
  select date_trunc('week', now() at time zone
    case when public.is_timezone(p.timezone) then p.timezone else 'UTC' end)::date
  from public.profiles p where p.id = auth.uid()
$$;

create function public.week_stats(p_week_start date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := public.require_user();
  v_tz text;
  v_from timestamptz;
  v_to timestamptz;
begin
  select case when public.is_timezone(timezone) then timezone else 'UTC' end into v_tz
  from public.profiles where id = v_uid;
  v_from := p_week_start::timestamp at time zone v_tz;
  v_to := (p_week_start + 7)::timestamp at time zone v_tz;
  return jsonb_build_object(
    'milestones', (select count(*) from public.milestones
                   where user_id = v_uid and completed_at >= v_from and completed_at < v_to),
    'entries', (select count(*) from public.progress_entries
                where user_id = v_uid and created_at >= v_from and created_at < v_to),
    'ideas', (select count(*) from public.ideas
              where user_id = v_uid and created_at >= v_from and created_at < v_to),
    'changes', (select count(*) from public.commitment_reflections
                where user_id = v_uid and kind in ('paused', 'abandoned', 'resumed')
                  and created_at >= v_from and created_at < v_to),
    'shipped', (select count(*) from public.shipping_records
                where user_id = v_uid and shipped_at >= v_from and shipped_at < v_to));
end $$;

create function public.save_weekly_review(
  p_accomplished text, p_slowed_by text, p_meaningful public.week_verdict,
  p_tempted boolean, p_next_focus text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := public.require_user();
  v_week date := public.current_week_start();
  v_id uuid;
begin
  insert into public.weekly_reviews
    (user_id, week_start, accomplished, slowed_by, meaningful, tempted, next_focus, stats)
  values (v_uid, v_week, coalesce(p_accomplished, ''), coalesce(p_slowed_by, ''), p_meaningful,
          p_tempted, p_next_focus, public.week_stats(v_week))
  on conflict (user_id, week_start) do update set
    accomplished = excluded.accomplished, slowed_by = excluded.slowed_by,
    meaningful = excluded.meaningful, tempted = excluded.tempted,
    next_focus = excluded.next_focus, stats = excluded.stats
  returning id into v_id;
  return v_id;
end $$;

-- ---------------------------------------------------- sharing and inviting
-- The only anonymous read path. It returns named fields, never the row, so a
-- column added later cannot leak by accident.
create function public.get_public_shipment(p_slug text)
returns table (title text, builder text, description text, milestones_total integer,
               started_at timestamptz, shipped_at timestamptz, deployment_url text, repository_url text)
language sql stable security definer set search_path = '' as $$
  select s.title, p.display_name,
         case when s.show_description then s.description end,
         s.milestones_total, s.started_at, s.shipped_at,
         case when s.show_links then s.deployment_url end,
         case when s.show_links then s.repository_url end
  from public.shipping_records s join public.profiles p on p.id = s.user_id
  where s.public_slug = p_slug and s.is_public
$$;

create function public.claim_invitation(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.require_user();
begin
  insert into public.invitations (inviter_id, invitee_id)
  select inviter.id, v_uid
  from public.profiles inviter, public.profiles me
  where inviter.invite_code = p_code and inviter.id <> v_uid
    and me.id = v_uid and me.created_at > now() - interval '7 days'
  on conflict (invitee_id) do nothing;
end $$;

-- ------------------------------------------------- service-role operations
create function public.check_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  insert into public.rate_limits as r (key, window_start) values (p_key, v_window)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;
  -- Opportunistic cleanup keeps the table small without a scheduler.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits <= p_max;
end $$;

-- Claims recipients before sending. A crash can skip an email but never repeat one.
create function public.claim_weekly_emails(p_limit integer)
returns table (user_id uuid, email text, display_name text, project text, done bigint, total bigint, next_step text)
language sql security definer set search_path = '' as $$
  with due as (
    select id from public.profiles
    where weekly_email_opt_in
      and weekly_email_last_week is distinct from date_trunc('week', now() at time zone 'utc')::date
    limit p_limit for update skip locked
  ), claimed as (
    update public.profiles p set weekly_email_last_week = date_trunc('week', now() at time zone 'utc')::date
    from due where p.id = due.id returning p.id, p.display_name
  )
  select c.id, u.email::text, c.display_name, k.title,
         (select count(*) from public.milestones m where m.commitment_id = k.id and m.completed_at is not null),
         (select count(*) from public.milestones m where m.commitment_id = k.id),
         k.next_step
  from claimed c join auth.users u on u.id = c.id
  left join public.commitments k on k.user_id = c.id and k.status = 'active'
  where u.email is not null
$$;

-- Definitions are documented in docs/product/METRICS.md.
create function public.product_metrics() returns jsonb
language sql stable security definer set search_path = '' as $$
  with people as (
    select id, created_at, onboarded_at from public.profiles where not is_internal
  ), actions as (
    select user_id, completed_at as at from public.milestones where completed_at is not null
    union all select user_id, created_at from public.progress_entries
    union all select user_id, created_at from public.ideas
    union all select user_id, created_at from public.weekly_reviews
    union all select user_id, shipped_at from public.shipping_records
  ), own as (
    select c.* from public.commitments c join people p on p.id = c.user_id
  ), week1 as (
    select p.id, exists (select 1 from actions a where a.user_id = p.id
      and a.at >= p.created_at + interval '7 days' and a.at < p.created_at + interval '14 days') as kept
    from people p where p.created_at <= now() - interval '14 days'
  ), month1 as (
    select p.id, exists (select 1 from actions a where a.user_id = p.id
      and a.at >= p.created_at + interval '30 days' and a.at < p.created_at + interval '37 days') as kept
    from people p where p.created_at <= now() - interval '37 days'
  )
  select jsonb_build_object(
    'landing_daily_visitors_total', (select count(*) from public.analytics_events where name = 'landing_viewed'),
    'signups', (select count(*) from people),
    'onboarded', (select count(*) from people where onboarded_at is not null),
    'committed', (select count(distinct user_id) from own),
    'captured_idea', (select count(distinct i.user_id) from public.ideas i join people p on p.id = i.user_id),
    'activated', (select count(distinct m.user_id) from public.milestones m join people p on p.id = m.user_id
                  where m.completed_at is not null),
    'weekly_active', (select count(distinct a.user_id) from actions a join people p on p.id = a.user_id
                      where a.at > now() - interval '7 days'),
    'week1_eligible', (select count(*) from week1),
    'week1_retained', (select count(*) from week1 where kept),
    'day30_eligible', (select count(*) from month1),
    'day30_retained', (select count(*) from month1 where kept),
    'commitments', (select count(*) from own),
    'shipped', (select count(*) from own where status = 'shipped'),
    'abandoned', (select count(*) from own where status = 'abandoned'),
    'reconsidered_and_stayed', (select count(*) from public.commitment_reflections r
                                join people p on p.id = r.user_id where r.kind = 'stayed'))
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_http_url(text), public.are_http_urls(text[]) to authenticated, service_role;
grant execute on function
  public.create_commitment(uuid, text, text, text, text, text, date, text, text[], uuid),
  public.add_milestone(uuid, text), public.set_milestone_done(uuid, boolean),
  public.reorder_milestones(uuid, uuid[]), public.log_progress(uuid, text, text, text, text),
  public.sleep_on_leaving(uuid), public.stay_with_commitment(uuid, public.leave_reason, text),
  public.leave_commitment(uuid, public.commitment_status, public.leave_reason, text, text),
  public.resume_commitment(uuid),
  public.ship_commitment(uuid, text, text, text, text, text),
  public.current_week_start(), public.week_stats(date),
  public.save_weekly_review(text, text, public.week_verdict, boolean, text),
  public.claim_invitation(text)
  to authenticated;
grant execute on function public.get_public_shipment(text) to anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer),
  public.claim_weekly_emails(integer), public.product_metrics() to service_role;
