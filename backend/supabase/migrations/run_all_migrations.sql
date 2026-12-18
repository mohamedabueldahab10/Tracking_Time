-- Time Tracker: the migrations 001 to 007 in one run. All or nothing: an error changes nothing.
begin;
-- 001_tables.sql : core tables for Time Tracker
-- RLS is enabled here with no policies, so access is denied until 002_rls.sql.

create extension if not exists btree_gist with schema extensions;

create type public.user_role as enum ('employee', 'manager', 'admin');
create type public.entry_status as enum ('pending', 'approved', 'corrected');

-- Profiles -----------------------------------------------------------------
create table public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  name                text not null check (char_length(trim(name)) between 1 and 100),
  role                public.user_role not null default 'employee',
  weekly_target_hours numeric(4, 1) not null default 40
                      check (weekly_target_hours between 0 and 80),
  avatar_path         text, -- storage path; signed URLs are created on read
  created_at          timestamptz not null default now()
);

-- Every new auth user becomes an 'employee'. The role is never read from sign-up
-- metadata, because the client controls that data.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), 'New user'), 100)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Planned shifts -----------------------------------------------------------
create table public.shifts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id),
  planned_start timestamptz not null,
  planned_end   timestamptz not null,
  location      text not null check (char_length(trim(location)) between 1 and 100),
  cancelled_at  timestamptz,
  created_at    timestamptz not null default now(),
  constraint shift_times_valid
    check (planned_end > planned_start and planned_end <= planned_start + interval '16 hours'),
  constraint shifts_do_not_overlap
    exclude using gist (user_id with =, tstzrange(planned_start, planned_end) with &&)
    where (cancelled_at is null)
);

create index shifts_start_idx on public.shifts (planned_start);

-- Time entries -------------------------------------------------------------
create table public.time_entries (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references public.profiles (id),
  shift_id                uuid references public.shifts (id),
  clock_in                timestamptz not null default now(),
  clock_out               timestamptz,
  status                  public.entry_status not null default 'pending',
  -- Set when the entry is closed, so a later change of the rules never
  -- rewrites hours that were already worked.
  required_break_minutes  integer not null default 0 check (required_break_minutes >= 0),
  break_deduction_minutes integer not null default 0 check (break_deduction_minutes >= 0),
  approved_by             uuid references public.profiles (id),
  corrected_by            uuid references public.profiles (id),
  correction_note         text,
  created_at              timestamptz not null default now(),
  constraint entry_times_valid check (clock_out > clock_in),
  constraint correction_has_note
    check (corrected_by is null or char_length(trim(correction_note)) >= 3),
  constraint entries_do_not_overlap
    exclude using gist (user_id with =, tstzrange(clock_in, clock_out) with &&)
);

-- At most one running entry per person, even with two requests at once.
create unique index one_open_entry_per_user
  on public.time_entries (user_id) where clock_out is null;
create index time_entries_clock_in_idx on public.time_entries (clock_in desc);
create index time_entries_shift_idx on public.time_entries (shift_id);

-- Breaks -------------------------------------------------------------------
create table public.breaks (
  id            uuid primary key default gen_random_uuid(),
  time_entry_id uuid not null references public.time_entries (id) on delete cascade,
  start_at      timestamptz not null default now(),
  end_at        timestamptz,
  constraint break_times_valid check (end_at > start_at),
  constraint breaks_do_not_overlap
    exclude using gist (time_entry_id with =, tstzrange(start_at, end_at) with &&)
);

create unique index one_open_break_per_entry
  on public.breaks (time_entry_id) where end_at is null;

-- Break rules --------------------------------------------------------------
create table public.break_rules (
  id                     uuid primary key default gen_random_uuid(),
  min_work_minutes       integer not null unique check (min_work_minutes > 0),
  required_break_minutes integer not null check (required_break_minutes > 0)
);

insert into public.break_rules (min_work_minutes, required_break_minutes)
values (360, 30), (540, 45);

-- History of manager changes -------------------------------------------------
create table public.time_entry_changes (
  id            bigint generated always as identity primary key,
  time_entry_id uuid not null references public.time_entries (id) on delete cascade,
  actor_id      uuid not null references public.profiles (id),
  action        text not null check (action in ('corrected', 'approved')),
  note          text,
  before        jsonb not null,
  after         jsonb not null,
  created_at    timestamptz not null default now()
);

create index time_entry_changes_entry_idx on public.time_entry_changes (time_entry_id);

-- Deny by default ----------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.shifts             enable row level security;
alter table public.time_entries       enable row level security;
alter table public.breaks             enable row level security;
alter table public.break_rules        enable row level security;
alter table public.time_entry_changes enable row level security;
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
-- 003_auth_hook.sql : adds profiles.role to every JWT as the 'user_role' claim
-- After running it, enable the hook in the Supabase dashboard:
-- Authentication > Hooks > Customize Access Token (JWT) Claims.

create function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_role public.user_role;
begin
  select p.role into v_role
  from public.profiles p
  where p.id = (event ->> 'user_id')::uuid;

  -- A missing profile falls back to the least privileged role.
  return jsonb_set(
    event,
    '{claims,user_role}',
    to_jsonb(coalesce(v_role, 'employee'::public.user_role)::text)
  );
end;
$$;

-- Only Supabase Auth may call the hook.
revoke execute on function public.custom_access_token_hook(jsonb)
  from public, anon, authenticated;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;

grant usage on schema public to supabase_auth_admin;
grant select on public.profiles to supabase_auth_admin;

create policy "profiles: auth hook read" on public.profiles
  for select to supabase_auth_admin using (true);
-- 004_clock.sql : clock in, breaks, clock out
--
-- All times come from the server. The phone cannot send a time.
-- Errors are raised with code P0001 and a stable name as the message, such as
-- ALREADY_CLOCKED_IN, which the API turns into a readable answer.

create function public.minutes_between(p_from timestamptz, p_to timestamptz)
returns integer
language sql
immutable
set search_path = ''
as $$
  select greatest(floor(extract(epoch from p_to - p_from) / 60), 0)::integer;
$$;

-- What the break rules ask for, and how much is taken off the paid time.
-- Working past the limit without the break costs the missing minutes, but never
-- pushes the paid time below the limit itself: 6 h 10 min without a break is paid
-- as 6 h 00 min, not as 5 h 40 min.
create function public.apply_break_rules(p_work_minutes integer, p_break_minutes integer)
returns table (required_minutes integer, deduction_minutes integer)
language sql
stable
set search_path = ''
as $$
  select coalesce(max(r.required_break_minutes), 0),
         coalesce(max(greatest(least(
           r.required_break_minutes - p_break_minutes,
           p_work_minutes - r.min_work_minutes
         ), 0)), 0)
  from public.break_rules r
  where p_work_minutes > r.min_work_minutes;
$$;

-- Internal: recalculates the break rules of a closed entry.
create function public.settle_entry(p_entry_id uuid)
returns public.time_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry  public.time_entries;
  v_breaks integer;
begin
  select * into strict v_entry from public.time_entries where id = p_entry_id;
  select coalesce(sum(public.minutes_between(b.start_at, b.end_at)), 0)
    into v_breaks
  from public.breaks b where b.time_entry_id = p_entry_id;

  update public.time_entries e
  set required_break_minutes = r.required_minutes,
      break_deduction_minutes = r.deduction_minutes
  from public.apply_break_rules(
    public.minutes_between(v_entry.clock_in, v_entry.clock_out) - v_breaks, v_breaks) r
  where e.id = p_entry_id
  returning e.* into v_entry;
  return v_entry;
end;
$$;

create function public.clock_in()
returns public.time_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := (select auth.uid());
  v_shift uuid;
  v_entry public.time_entries;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  -- The shift that is running now, or else the closest one of today (Cairo time).
  select s.id into v_shift
  from public.shifts s
  where s.user_id = v_uid and s.cancelled_at is null
    and ((s.planned_start at time zone 'Africa/Cairo')::date
           = (now() at time zone 'Africa/Cairo')::date
         or now() between s.planned_start and s.planned_end)
  order by (now() between s.planned_start and s.planned_end) desc,
           abs(extract(epoch from s.planned_start - now()))
  limit 1;

  begin
    insert into public.time_entries (user_id, shift_id, clock_in)
    values (v_uid, v_shift, now())
    returning * into v_entry;
  exception when unique_violation or exclusion_violation then
    raise exception 'ALREADY_CLOCKED_IN' using errcode = 'P0001';
  end;
  return v_entry;
end;
$$;

create function public.start_break(p_entry_id uuid)
returns public.breaks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.time_entries;
  v_break public.breaks;
begin
  -- The lock keeps a clock-out on another device from closing the entry meanwhile.
  select * into v_entry from public.time_entries
  where id = p_entry_id and user_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'ENTRY_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_entry.clock_out is not null then
    raise exception 'NOT_CLOCKED_IN' using errcode = 'P0001';
  end if;

  begin
    insert into public.breaks (time_entry_id) values (p_entry_id) returning * into v_break;
  exception when unique_violation or exclusion_violation then
    raise exception 'ALREADY_ON_BREAK' using errcode = 'P0001';
  end;
  return v_break;
end;
$$;

create function public.end_break(p_break_id uuid)
returns public.breaks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_break public.breaks;
begin
  select b.* into v_break
  from public.breaks b
  join public.time_entries e on e.id = b.time_entry_id
  where b.id = p_break_id and e.user_id = (select auth.uid())
  for update of e, b;

  if not found then
    raise exception 'BREAK_NOT_FOUND' using errcode = 'P0001';
  end if;
  -- A repeated request returns the break as it is.
  if v_break.end_at is null then
    update public.breaks set end_at = now() where id = p_break_id returning * into v_break;
  end if;
  return v_break;
end;
$$;

create function public.clock_out()
returns public.time_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.time_entries;
begin
  select * into v_entry from public.time_entries
  where user_id = (select auth.uid()) and clock_out is null
  for update;

  if not found then
    raise exception 'NOT_CLOCKED_IN' using errcode = 'P0001';
  end if;

  -- A running break ends together with the work.
  update public.breaks set end_at = now() where time_entry_id = v_entry.id and end_at is null;
  update public.time_entries set clock_out = now() where id = v_entry.id;
  return public.settle_entry(v_entry.id);
end;
$$;

revoke execute on function public.settle_entry(uuid)
  from public, anon, authenticated, service_role;
revoke execute on function
  public.clock_in(), public.clock_out(), public.start_break(uuid), public.end_break(uuid)
  from public, anon;
grant execute on function
  public.clock_in(), public.clock_out(), public.start_break(uuid), public.end_break(uuid)
  to authenticated;
grant execute on function public.settle_entry(uuid) to service_role;
-- 005_manage_entries.sql : corrections and approvals by managers
-- Every change keeps the old values in time_entry_changes. Nobody can correct or
-- approve their own time.

-- Internal: the parts of an entry that a manager can change.
create function public.entry_snapshot(p_entry_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'clock_in', e.clock_in, 'clock_out', e.clock_out, 'status', e.status,
    'breaks', coalesce((
      select jsonb_agg(jsonb_build_object('start_at', b.start_at, 'end_at', b.end_at)
                       order by b.start_at)
      from public.breaks b where b.time_entry_id = e.id), '[]'::jsonb))
  from public.time_entries e where e.id = p_entry_id;
$$;

-- Internal: locks an entry for the calling manager, or raises.
create function public.lock_entry_for_manager(p_entry_id uuid)
returns public.time_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.time_entries;
begin
  if not public.is_manager() then
    raise exception 'Managers only' using errcode = '42501';
  end if;
  select * into v_entry from public.time_entries where id = p_entry_id for update;
  if not found then
    raise exception 'ENTRY_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_entry.user_id = (select auth.uid()) then
    raise exception 'OWN_ENTRY' using errcode = 'P0001';
  end if;
  return v_entry;
end;
$$;

-- p_breaks: null keeps the breaks, a list of {start_at, end_at} replaces them.
create function public.correct_entry(
  p_entry_id  uuid,
  p_clock_in  timestamptz,
  p_clock_out timestamptz,
  p_note      text,
  p_breaks    jsonb default null
)
returns public.time_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry  public.time_entries := public.lock_entry_for_manager(p_entry_id);
  v_before jsonb := public.entry_snapshot(p_entry_id);
begin
  if char_length(trim(coalesce(p_note, ''))) < 3 then
    raise exception 'NOTE_REQUIRED' using errcode = 'P0001';
  end if;
  if p_clock_in is null or p_clock_out is null or p_clock_out <= p_clock_in
     or p_clock_out > now() or p_clock_out > p_clock_in + interval '24 hours' then
    raise exception 'INVALID_TIMES' using errcode = 'P0001';
  end if;

  begin
    if p_breaks is not null then
      delete from public.breaks where time_entry_id = p_entry_id;
      insert into public.breaks (time_entry_id, start_at, end_at)
      select p_entry_id, b.start_at, b.end_at
      from jsonb_to_recordset(p_breaks) as b (start_at timestamptz, end_at timestamptz);
    end if;

    update public.time_entries
    set clock_in = p_clock_in, clock_out = p_clock_out, status = 'corrected',
        corrected_by = (select auth.uid()), correction_note = trim(p_note), approved_by = null
    where id = p_entry_id;
  exception
    when exclusion_violation then
      raise exception 'OVERLAPPING_TIMES' using errcode = 'P0001';
    when check_violation or not_null_violation then
      raise exception 'INVALID_TIMES' using errcode = 'P0001';
  end;

  if exists (
    select 1 from public.breaks b
    where b.time_entry_id = p_entry_id
      and (b.end_at is null or b.start_at < p_clock_in or b.end_at > p_clock_out)
  ) then
    raise exception 'BREAK_OUTSIDE_ENTRY' using errcode = 'P0001';
  end if;

  v_entry := public.settle_entry(p_entry_id);
  insert into public.time_entry_changes (time_entry_id, actor_id, action, note, before, after)
  values (p_entry_id, (select auth.uid()), 'corrected', trim(p_note),
          v_before, public.entry_snapshot(p_entry_id));
  return v_entry;
end;
$$;

create function public.approve_entry(p_entry_id uuid)
returns public.time_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry  public.time_entries := public.lock_entry_for_manager(p_entry_id);
  v_before jsonb := public.entry_snapshot(p_entry_id);
begin
  if v_entry.clock_out is null then
    raise exception 'ENTRY_STILL_OPEN' using errcode = 'P0001';
  end if;
  -- A repeated request changes nothing.
  if v_entry.status = 'approved' then return v_entry; end if;

  update public.time_entries
  set status = 'approved', approved_by = (select auth.uid())
  where id = p_entry_id returning * into v_entry;

  insert into public.time_entry_changes (time_entry_id, actor_id, action, before, after)
  values (p_entry_id, (select auth.uid()), 'approved', v_before, public.entry_snapshot(p_entry_id));
  return v_entry;
end;
$$;

revoke execute on function public.entry_snapshot(uuid), public.lock_entry_for_manager(uuid)
  from public, anon, authenticated, service_role;
revoke execute on function
  public.correct_entry(uuid, timestamptz, timestamptz, text, jsonb), public.approve_entry(uuid)
  from public, anon;
grant execute on function
  public.correct_entry(uuid, timestamptz, timestamptz, text, jsonb), public.approve_entry(uuid)
  to authenticated;
-- 006_reports.sql : worked time, overtime and late arrivals
--
-- Rules (days and weeks are in Africa/Cairo, and a week starts on Sunday):
-- * Worked time = clock-out - clock-in - breaks - deduction of the break rules.
-- * An entry belongs to the day on which it starts, also when it ends after midnight.
-- * Late = the first clock-in of a shift, more than 5 minutes after its start.
-- * Overtime = time above the weekly target. It is counted on the day on which the
--   target was passed, so days, weeks and months always add up to the same total.

create function public.week_start(p_day date)
returns date
language sql
immutable
set search_path = ''
as $$
  select p_day - extract(dow from p_day)::integer;
$$;

-- One row per entry with its calculated values. security_invoker: RLS applies.
create view public.time_entry_details
with (security_invoker = true)
as
select
  e.id, e.user_id, e.shift_id, e.clock_in, e.clock_out, e.status,
  e.required_break_minutes, e.break_deduction_minutes,
  e.approved_by, e.corrected_by, e.correction_note,
  (e.clock_in at time zone 'Africa/Cairo')::date as day,
  b.minutes as break_minutes,
  greatest(public.minutes_between(e.clock_in, coalesce(e.clock_out, now()))
           - b.minutes - e.break_deduction_minutes, 0) as worked_minutes,
  case
    when s.id is not null
      and e.clock_in > s.planned_start + interval '5 minutes'
      and not exists (
        select 1 from public.time_entries f
        where f.shift_id = e.shift_id and f.clock_in < e.clock_in)
    then public.minutes_between(s.planned_start, e.clock_in)
    else 0
  end as late_minutes
from public.time_entries e
left join public.shifts s on s.id = e.shift_id
cross join lateral (
  select coalesce(sum(public.minutes_between(br.start_at, coalesce(br.end_at, now()))), 0)::integer
    as minutes
  from public.breaks br where br.time_entry_id = e.id
) b;

-- Core: one row per person and day with any work (internal).
create function public.work_days(p_from date, p_to date, p_include_open boolean)
returns table (
  user_id uuid, day date, worked_minutes integer, overtime_minutes integer,
  late_arrivals integer, late_minutes integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with days as (
    select d.user_id, d.day, sum(d.worked_minutes)::integer as worked,
           count(*) filter (where d.late_minutes > 0)::integer as late_count,
           sum(d.late_minutes)::integer as late
    from public.time_entry_details d
    -- Whole weeks, because overtime depends on the earlier days of the week.
    where d.clock_in >= public.week_start(p_from)::timestamp at time zone 'Africa/Cairo'
      and d.clock_in < (p_to + 1)::timestamp at time zone 'Africa/Cairo'
      and (p_include_open or d.clock_out is not null)
    group by d.user_id, d.day
  ),
  running as (
    select days.*, (p.weekly_target_hours * 60)::integer as target,
           sum(days.worked) over (
             partition by days.user_id, public.week_start(days.day) order by days.day
           )::integer as week_total
    from days join public.profiles p on p.id = days.user_id
  )
  select r.user_id, r.day, r.worked,
         least(greatest(r.week_total - r.target, 0), r.worked),
         r.late_count, r.late
  from running r
  where r.day between p_from and p_to;
$$;

-- Managers: GET /reports/summary and /reports/export. No rows for anybody else.
create function public.report_summary(
  p_from date, p_to date, p_group text default 'day', p_user_id uuid default null
)
returns table (
  period_start date, user_id uuid, name text,
  worked_minutes integer, overtime_minutes integer,
  late_arrivals integer, late_minutes integer, days_worked integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select case p_group
           when 'month' then date_trunc('month', w.day)::date
           when 'week' then public.week_start(w.day)
           else w.day
         end as period,
         p.id, p.name, sum(w.worked_minutes)::integer, sum(w.overtime_minutes)::integer,
         sum(w.late_arrivals)::integer, sum(w.late_minutes)::integer, count(*)::integer
  from public.work_days(p_from, least(p_to, p_from + 365), false) w
  join public.profiles p on p.id = w.user_id
  where (select public.is_manager()) and (p_user_id is null or p.id = p_user_id)
  group by period, p.id, p.name
  order by period desc, p.name, p.id;
$$;

-- Employees: own hours and overtime per day, for the History screen.
create function public.my_work_days(p_from date, p_to date)
returns table (
  day date, worked_minutes integer, overtime_minutes integer, late_minutes integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select w.day, w.worked_minutes, w.overtime_minutes, w.late_minutes
  from public.work_days(p_from, least(p_to, p_from + 365), true) w
  where w.user_id = (select auth.uid())
  order by w.day desc;
$$;

-- Managers: the four KPI cards. Running entries count with their time so far.
create function public.dashboard_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Africa/Cairo')::date;
begin
  if not public.is_manager() then
    raise exception 'Managers only' using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'clocked_in_now', (select count(*) from public.time_entries where clock_out is null),
      'on_break_now', (select count(*) from public.breaks where end_at is null),
      'week_minutes', coalesce(sum(w.worked_minutes), 0),
      'week_overtime_minutes', coalesce(sum(w.overtime_minutes), 0),
      'late_today', coalesce(sum(w.late_arrivals) filter (where w.day = v_today), 0),
      'pending_entries', (select count(*) from public.time_entries
                          where status <> 'approved' and clock_out is not null)
    )
    from public.work_days(public.week_start(v_today), v_today, true) w
  );
end;
$$;

revoke all on public.time_entry_details from anon, authenticated, service_role;
grant select on public.time_entry_details to authenticated, service_role;
revoke execute on function public.work_days(date, date, boolean)
  from public, anon, authenticated;
revoke execute on function
  public.report_summary(date, date, text, uuid), public.my_work_days(date, date),
  public.dashboard_summary()
  from public, anon;
grant execute on function
  public.report_summary(date, date, text, uuid), public.my_work_days(date, date),
  public.dashboard_summary()
  to authenticated;
-- 007_storage_realtime.sql : private files and the live board

-- avatars: <user_id>/<file>     exports: <manager_id>/<file>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('exports', 'exports', false, 5242880, array['text/csv']);

create policy "avatars: upload own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text);

create policy "avatars: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text);

create policy "avatars: read own or manager" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars'
    and ((storage.foldername(objects.name))[1] = (select auth.uid())::text
         or (select public.is_manager())));

create policy "exports: manager upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'exports' and (select public.is_manager())
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text);

create policy "exports: manager read" on storage.objects
  for select to authenticated
  using (bucket_id = 'exports' and (select public.is_manager()));

-- Saves the path of an uploaded avatar. Returns the old path, so the API can
-- delete that file.
create function public.set_my_avatar(p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_old text;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if p_path !~ ('^' || v_uid || '/[0-9a-f-]{36}\.(jpg|png|webp)$') then
    raise exception 'INVALID_PATH' using errcode = 'P0001';
  end if;
  select avatar_path into v_old from public.profiles where id = v_uid for update;
  update public.profiles set avatar_path = p_path where id = v_uid;
  return v_old;
end;
$$;

revoke execute on function public.set_my_avatar(text) from public, anon;
grant execute on function public.set_my_avatar(text) to authenticated;

-- Realtime applies the policies above, so only managers see other people's entries.
alter publication supabase_realtime add table public.time_entries, public.breaks;
commit;
