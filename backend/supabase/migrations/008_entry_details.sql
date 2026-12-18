-- 008_entry_details.sql : adds the breaks, the shift and the person to each entry
-- The API reads an entry with one query. security_invoker: RLS applies.

create or replace view public.time_entry_details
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
  end as late_minutes,
  b.items as breaks,
  case when s.id is not null then jsonb_build_object(
    'id', s.id, 'planned_start', s.planned_start, 'planned_end', s.planned_end,
    'location', s.location) end as shift,
  p.name as employee_name,
  p.avatar_path as employee_avatar_path
from public.time_entries e
join public.profiles p on p.id = e.user_id
left join public.shifts s on s.id = e.shift_id
cross join lateral (
  select coalesce(sum(public.minutes_between(br.start_at, coalesce(br.end_at, now()))), 0)::integer
           as minutes,
         coalesce(jsonb_agg(jsonb_build_object(
           'id', br.id, 'start_at', br.start_at, 'end_at', br.end_at)
           order by br.start_at), '[]'::jsonb) as items
  from public.breaks br where br.time_entry_id = e.id
) b;
