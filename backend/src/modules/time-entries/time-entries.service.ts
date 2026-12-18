import { notFound, unwrap } from '../../lib/errors.js';
import type { Db } from '../../lib/supabase.js';
import { addDays, cairoDay, dayStart } from '../../lib/time.js';
import type { CorrectEntryInput, ListEntriesQuery, MyEntriesQuery } from './time-entries.schema.js';

const COLUMNS =
  'id, user_id, employee_name, day, clock_in, clock_out, status, worked_minutes, break_minutes, required_break_minutes, break_deduction_minutes, late_minutes, breaks, shift, correction_note';

export async function getEntry(db: Db, id: string) {
  const entry = unwrap(
    await db.from('time_entry_details').select(COLUMNS).eq('id', id).maybeSingle(),
  );
  if (!entry) throw notFound('Entry');
  return entry;
}

export async function clockIn(db: Db) {
  return getEntry(db, unwrap(await db.rpc('clock_in')).id);
}

export async function clockOut(db: Db) {
  return getEntry(db, unwrap(await db.rpc('clock_out')).id);
}

export async function startBreak(db: Db, entryId: string) {
  unwrap(await db.rpc('start_break', { p_entry_id: entryId }));
  return getEntry(db, entryId);
}

/** Everything that the Clock screen needs, in one request. */
export async function getToday(db: Db, userId: string) {
  const today = cairoDay();
  const [entries, shifts, rules] = await Promise.all([
    db
      .from('time_entry_details')
      .select(COLUMNS)
      .eq('user_id', userId)
      // An entry that still runs counts, even if it started on an earlier day.
      .or(`day.eq.${today},clock_out.is.null`)
      .order('clock_in'),
    db
      .from('shifts')
      .select('id, planned_start, planned_end, location')
      .eq('user_id', userId)
      .is('cancelled_at', null)
      .gte('planned_start', dayStart(today))
      .lt('planned_start', dayStart(addDays(today, 1)))
      .order('planned_start'),
    db
      .from('break_rules')
      .select('min_work_minutes, required_break_minutes')
      .order('min_work_minutes'),
  ]);
  const items = unwrap(entries);
  return {
    // Lets the phone correct its own clock for the running timer.
    server_time: new Date().toISOString(),
    open_entry: items.find((entry) => entry.clock_out === null) ?? null,
    entries: items,
    shifts: unwrap(shifts),
    break_rules: unwrap(rules),
  };
}

export async function listMyDays(db: Db, from: string, to: string) {
  return unwrap(await db.rpc('my_work_days', { p_from: from, p_to: to }));
}

export async function listMyEntries(db: Db, userId: string, query: MyEntriesQuery) {
  return listEntries(db, { ...query, employee_id: userId });
}

export async function listEntries(db: Db, query: ListEntriesQuery) {
  const { page, limit, from, to, employee_id, status } = query;
  const offset = (page - 1) * limit;

  let request = db
    .from('time_entry_details')
    .select(COLUMNS, { count: 'exact' })
    .order('clock_in', { ascending: false })
    .order('id')
    .range(offset, offset + limit - 1);

  if (employee_id) request = request.eq('user_id', employee_id);
  if (from) request = request.gte('clock_in', dayStart(from));
  if (to) request = request.lt('clock_in', dayStart(addDays(to, 1)));
  if (status === 'open') request = request.is('clock_out', null);
  else if (status) request = request.eq('status', status).not('clock_out', 'is', null);

  const { data, error, count } = await request;
  // PGRST103: the page is past the last row, which is an empty page for the client.
  if (error?.code === 'PGRST103') return { items: [], page, limit, total: count ?? 0 };
  return { items: unwrap({ data, error }), page, limit, total: count ?? 0 };
}

export async function correctEntry(db: Db, id: string, input: CorrectEntryInput) {
  unwrap(
    await db.rpc('correct_entry', {
      p_entry_id: id,
      p_clock_in: input.clock_in,
      p_clock_out: input.clock_out,
      p_note: input.note,
      ...(input.breaks ? { p_breaks: input.breaks } : {}),
    }),
  );
  return getEntry(db, id);
}

export async function approveEntry(db: Db, id: string) {
  unwrap(await db.rpc('approve_entry', { p_entry_id: id }));
  return getEntry(db, id);
}

export async function listChanges(db: Db, id: string) {
  return unwrap(
    await db
      .from('time_entry_changes')
      .select(
        'id, action, note, before, after, created_at, actor:profiles!time_entry_changes_actor_id_fkey(id, name)',
      )
      .eq('time_entry_id', id)
      .order('id', { ascending: false }),
  );
}
