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
