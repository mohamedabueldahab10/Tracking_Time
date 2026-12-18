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
