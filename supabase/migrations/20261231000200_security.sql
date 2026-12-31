-- Privileges and Row Level Security.
-- Two layers: GRANTs decide which columns and verbs exist for a role at all;
-- RLS decides which rows. Anything not granted here is denied.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- CHECK constraints run with the caller's privileges.
grant execute on function public.is_http_url(text), public.are_http_urls(text[]) to authenticated, service_role;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;

alter table public.profiles enable row level security;
alter table public.commitments enable row level security;
alter table public.milestones enable row level security;
alter table public.ideas enable row level security;
alter table public.progress_entries enable row level security;
alter table public.commitment_reflections enable row level security;
alter table public.shipping_records enable row level security;
alter table public.weekly_reviews enable row level security;
alter table public.github_connections enable row level security;
alter table public.invitations enable row level security;
alter table public.feedback enable row level security;
alter table public.analytics_events enable row level security; -- no policies: service role only
alter table public.rate_limits enable row level security;      -- no policies: service role only

-- (select auth.uid()) is evaluated once per statement rather than once per row.

grant select on public.profiles to authenticated;
grant update (display_name, timezone, onboarded_at, cooling_off_hours, weekly_email_opt_in)
  on public.profiles to authenticated;
create policy "read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- No INSERT, no DELETE, and no UPDATE on status, reason or dates: those change only
-- through the functions in the next migration.
grant select on public.commitments to authenticated;
grant update (title, description, problem, definition_of_done, target_date, next_step, repo_full_name)
  on public.commitments to authenticated;
create policy "read own commitments" on public.commitments for select to authenticated
  using (user_id = (select auth.uid()));
create policy "edit own active commitment" on public.commitments for update to authenticated
  using (user_id = (select auth.uid()) and status = 'active')
  with check (user_id = (select auth.uid()) and status = 'active');

grant select, delete on public.milestones to authenticated;
grant update (title) on public.milestones to authenticated;
create policy "read own milestones" on public.milestones for select to authenticated
  using (user_id = (select auth.uid()));
create policy "rename own milestones" on public.milestones for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "delete own milestones" on public.milestones for delete to authenticated
  using (user_id = (select auth.uid()));

-- user_id is deliberately not insertable: the column default supplies auth.uid().
grant select, delete on public.ideas to authenticated;
grant insert (title, description, category, links, notes) on public.ideas to authenticated;
grant update (title, description, category, links, notes, archived_at) on public.ideas to authenticated;
create policy "read own ideas" on public.ideas for select to authenticated
  using (user_id = (select auth.uid()));
create policy "capture ideas" on public.ideas for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "edit own ideas" on public.ideas for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "delete own ideas" on public.ideas for delete to authenticated
  using (user_id = (select auth.uid()));

grant select on public.progress_entries to authenticated;
create policy "read own entries" on public.progress_entries for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.commitment_reflections to authenticated;
create policy "read own reflections" on public.commitment_reflections for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.shipping_records to authenticated;
grant update (is_public, show_description, show_links) on public.shipping_records to authenticated;
create policy "read own shipping records" on public.shipping_records for select to authenticated
  using (user_id = (select auth.uid()));
create policy "choose visibility of own records" on public.shipping_records for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.weekly_reviews to authenticated;
create policy "read own reviews" on public.weekly_reviews for select to authenticated
  using (user_id = (select auth.uid()));

-- The encrypted token column is not readable, even by its owner.
grant select (user_id, login, connected_at), delete on public.github_connections to authenticated;
create policy "read own connection" on public.github_connections for select to authenticated
  using (user_id = (select auth.uid()));
create policy "disconnect own github" on public.github_connections for delete to authenticated
  using (user_id = (select auth.uid()));

grant select on public.invitations to authenticated;
create policy "inviter sees own invitations" on public.invitations for select to authenticated
  using (inviter_id = (select auth.uid()));

grant insert (kind, message, page, may_quote) on public.feedback to authenticated;
create policy "send feedback" on public.feedback for insert to authenticated
  with check (user_id = (select auth.uid()));
