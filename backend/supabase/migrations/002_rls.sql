-- 002_rls.sql : privileges and row level security
--
-- * The role comes from the 'user_role' JWT claim, added by 003_auth_hook.sql.
-- * Managers and admins have the same rights. Nobody can change a role from a client.
-- * Nobody writes entries or breaks directly, not even admins: the functions in
--   004 and 005 use the server clock and check the rules.

create function public.is_manager()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'user_role', '') in ('manager', 'admin');
$$;

-- Privileges: start from nothing, then grant only what is needed -----------
revoke all on public.profiles, public.shifts, public.time_entries, public.breaks,
              public.break_rules, public.time_entry_changes
  from anon, authenticated, service_role;

grant select on public.profiles, public.shifts, public.time_entries, public.breaks,
                public.break_rules, public.time_entry_changes
  to authenticated;
grant update (name, weekly_target_hours) on public.profiles to authenticated;
grant insert (user_id, planned_start, planned_end, location) on public.shifts to authenticated;
grant update (user_id, planned_start, planned_end, location, cancelled_at)
  on public.shifts to authenticated;

-- service_role is used by the seed script only.
grant select, insert, update, delete
  on public.profiles, public.shifts, public.time_entries, public.breaks,
     public.break_rules, public.time_entry_changes
  to service_role;

create policy "profiles: read own or manager" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

create policy "profiles: manager update" on public.profiles
  for update to authenticated
  using ((select public.is_manager())) with check ((select public.is_manager()));

create policy "shifts: read own or manager" on public.shifts
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "shifts: manager create" on public.shifts
  for insert to authenticated with check ((select public.is_manager()));

create policy "shifts: manager update" on public.shifts
  for update to authenticated
  using ((select public.is_manager())) with check ((select public.is_manager()));

create policy "entries: read own or manager" on public.time_entries
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

-- The policy of time_entries applies inside the subquery.
create policy "breaks: read with the entry" on public.breaks
  for select to authenticated
  using (exists (select 1 from public.time_entries e where e.id = time_entry_id));

create policy "changes: read with the entry" on public.time_entry_changes
  for select to authenticated
  using (exists (select 1 from public.time_entries e where e.id = time_entry_id));

create policy "break rules: read" on public.break_rules
  for select to authenticated using (true);
