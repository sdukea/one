-- ONE: core schema.
-- Every user-owned table carries user_id, even where it could be derived through a
-- join. That keeps RLS policies to a single indexed equality check, and composite
-- foreign keys (commitment_id, user_id) make it impossible for the copies to disagree.

create type public.commitment_status as enum ('active', 'paused', 'abandoned', 'shipped');
create type public.reflection_kind as enum ('stayed', 'paused', 'abandoned', 'resumed', 'shipped');
create type public.leave_reason as enum
  ('stuck', 'lost_interest', 'not_valuable', 'better_opportunity', 'circumstances', 'other');
create type public.idea_category as enum ('product', 'tool', 'library', 'experiment', 'learning', 'other');
create type public.week_verdict as enum ('yes', 'somewhat', 'no');
create type public.feedback_kind as enum ('bug', 'confusing', 'missing', 'suggestion');

create function public.is_http_url(p text) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select p ~* '^https?://[^\s<>"]+$' and char_length(p) <= 500
$$;

create function public.are_http_urls(p text[]) returns boolean
language sql immutable parallel safe set search_path = '' as $$
  select coalesce(bool_and(public.is_http_url(u)), true) from unnest(p) as u
$$;

create function public.is_timezone(p text) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  perform now() at time zone p;
  return p is not null;
exception when others then
  return false;
end $$;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  timezone text not null default 'UTC' check (char_length(timezone) <= 64),
  onboarded_at timestamptz,
  cooling_off_hours smallint not null default 24 check (cooling_off_hours in (0, 24, 48, 72)),
  weekly_email_opt_in boolean not null default false,
  weekly_email_last_week date,
  invite_code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  is_internal boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------- commitments
create table public.commitments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  problem text not null default '' check (char_length(problem) <= 500),
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  definition_of_done text not null check (char_length(btrim(definition_of_done)) between 1 and 1000),
  original_definition_of_done text not null,
  target_date date not null,
  next_step text not null default '' check (char_length(next_step) <= 200),
  repo_full_name text check (repo_full_name ~ '^[A-Za-z0-9_.-]{1,100}/[A-Za-z0-9_.-]{1,100}$'),
  status public.commitment_status not null default 'active',
  leave_considered_at timestamptz,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Target for composite foreign keys from child tables.
  unique (id, user_id),
  constraint ended_iff_not_active check ((status = 'active') = (ended_at is null))
);

-- THE rule. A partial unique index: at most one row per user where status = 'active'.
-- It holds under any concurrency, from any client, including a buggy one.
create unique index one_active_commitment_per_user
  on public.commitments (user_id) where (status = 'active');
create index commitments_history on public.commitments (user_id, started_at desc);

-- -------------------------------------------------------------- milestones
create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null,
  user_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 140),
  position integer not null check (position >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (commitment_id, user_id)
    references public.commitments (id, user_id) on delete cascade,
  -- Deferred so a reorder can swap positions inside one transaction.
  constraint milestone_position_unique unique (commitment_id, position) deferrable initially deferred
);
create index milestones_completed on public.milestones (user_id, completed_at desc)
  where completed_at is not null;

-- ------------------------------------------------------------------- ideas
create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  category public.idea_category not null default 'other',
  links text[] not null default '{}' check (cardinality(links) <= 5 and public.are_http_urls(links)),
  notes text not null default '' check (char_length(notes) <= 4000),
  archived_at timestamptz,
  promoted_commitment_id uuid references public.commitments (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ideas_by_user on public.ideas (user_id, created_at desc);
create index ideas_promoted on public.ideas (promoted_commitment_id) where promoted_commitment_id is not null;

-- -------------------------------------------------------- progress entries
create table public.progress_entries (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null,
  user_id uuid not null,
  worked_on text not null default '' check (char_length(worked_on) <= 1000),
  accomplished text not null default '' check (char_length(accomplished) <= 1000),
  next_step text not null default '' check (char_length(next_step) <= 200),
  blocker text not null default '' check (char_length(blocker) <= 500),
  created_at timestamptz not null default now(),
  foreign key (commitment_id, user_id)
    references public.commitments (id, user_id) on delete cascade,
  constraint entry_not_empty check (btrim(worked_on || accomplished || next_step || blocker) <> '')
);
create index progress_by_commitment on public.progress_entries (commitment_id, created_at desc);
create index progress_by_user on public.progress_entries (user_id, created_at desc);

-- ------------------------------------------------------------- reflections
-- Append-only history of every decision about a commitment.
create table public.commitment_reflections (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null,
  user_id uuid not null,
  kind public.reflection_kind not null,
  reason public.leave_reason,
  explanation text not null default '' check (char_length(explanation) <= 1000),
  reflection text not null default '' check (char_length(reflection) <= 2000),
  milestones_done integer not null check (milestones_done >= 0),
  milestones_total integer not null check (milestones_total >= milestones_done),
  created_at timestamptz not null default now(),
  foreign key (commitment_id, user_id)
    references public.commitments (id, user_id) on delete cascade,
  constraint leaving_needs_reason check (kind not in ('paused', 'abandoned') or reason is not null)
);
create index reflections_by_commitment on public.commitment_reflections (commitment_id, created_at desc);
create index reflections_by_user on public.commitment_reflections (user_id, created_at desc);

-- -------------------------------------------------------- shipping records
-- A snapshot, not a view: later edits elsewhere must not rewrite what was shipped.
create table public.shipping_records (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null unique,
  user_id uuid not null,
  title text not null,
  description text not null,
  definition_of_done text not null,
  milestones_total integer not null check (milestones_total > 0),
  deployment_url text check (public.is_http_url(deployment_url)),
  repository_url text check (public.is_http_url(repository_url)),
  release_notes text not null default '' check (char_length(release_notes) <= 4000),
  accomplished text not null check (char_length(btrim(accomplished)) between 1 and 2000),
  learned text not null default '' check (char_length(learned) <= 2000),
  started_at timestamptz not null,
  shipped_at timestamptz not null default now(),
  is_public boolean not null default false,
  show_description boolean not null default false,
  show_links boolean not null default false,
  public_slug text not null unique default replace(gen_random_uuid()::text, '-', ''),
  foreign key (commitment_id, user_id)
    references public.commitments (id, user_id) on delete cascade
);
create index shipping_by_user on public.shipping_records (user_id, shipped_at desc);

-- ---------------------------------------------------------- weekly reviews
create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  accomplished text not null default '' check (char_length(accomplished) <= 2000),
  slowed_by text not null default '' check (char_length(slowed_by) <= 2000),
  meaningful public.week_verdict not null,
  tempted boolean not null,
  next_focus text not null check (char_length(btrim(next_focus)) between 1 and 500),
  stats jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, week_start)
);

-- ------------------------------------------------------ github connections
create table public.github_connections (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  login text not null,
  token_ciphertext text not null,
  connected_at timestamptz not null default now()
);

-- ------------------------------------------------------------- invitations
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  invitee_id uuid not null unique references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (inviter_id <> invitee_id)
);
create index invitations_by_inviter on public.invitations (inviter_id);

-- ---------------------------------------------------------------- feedback
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references public.profiles (id) on delete set null,
  kind public.feedback_kind not null,
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  page text not null default '' check (char_length(page) <= 200),
  may_quote boolean not null default false,
  created_at timestamptz not null default now()
);
create index feedback_by_user on public.feedback (user_id);

-- -------------------------------------------------------- analytics events
-- Anonymous page events only. Everything a signed-in user does is already recorded
-- in the tables above, so the funnel is computed from facts, not duplicate tracking.
create table public.analytics_events (
  id bigint generated always as identity primary key,
  name text not null check (name in ('landing_viewed', 'invite_viewed', 'public_card_viewed')),
  visitor_day_hash text not null check (char_length(visitor_day_hash) = 64),
  referrer_host text check (char_length(referrer_host) <= 200),
  day date not null default (now() at time zone 'utc')::date,
  created_at timestamptz not null default now(),
  unique (name, day, visitor_day_hash)
);

-- ------------------------------------------------------------- rate limits
create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);

-- ---------------------------------------------------------------- triggers
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger touch before update on public.commitments for each row execute function public.touch_updated_at();
create trigger touch before update on public.ideas for each row execute function public.touch_updated_at();
create trigger touch before update on public.weekly_reviews for each row execute function public.touch_updated_at();

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name',
                                new.raw_user_meta_data ->> 'user_name', ''), 60));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Milestones and progress notes are frozen once a commitment is no longer active.
-- FOR SHARE conflicts with the FOR UPDATE taken when shipping or leaving, so a
-- milestone cannot be reopened in the instant a project is being shipped.
create function public.require_active_commitment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := case when tg_op = 'DELETE' then old.commitment_id else new.commitment_id end;
  v_status public.commitment_status;
begin
  select status into v_status from public.commitments where id = v_id for share;
  -- Parent already gone: this is a cascade from deleting the account. Let it through.
  if found and v_status <> 'active' then
    raise exception 'This project is no longer active.' using errcode = 'ONE02';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create trigger active_only before insert or update or delete on public.milestones
  for each row execute function public.require_active_commitment();
create trigger active_only before insert or update or delete on public.progress_entries
  for each row execute function public.require_active_commitment();
