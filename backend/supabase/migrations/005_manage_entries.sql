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
