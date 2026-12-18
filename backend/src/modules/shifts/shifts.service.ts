import { notFound, unwrap } from '../../lib/errors.js';
import type { Db } from '../../lib/supabase.js';
import { addDays, dayStart, weekStart } from '../../lib/time.js';
import type { CreateShiftInput, ListShiftsQuery, UpdateShiftInput } from './shifts.schema.js';

const COLUMNS =
  'id, user_id, planned_start, planned_end, location, cancelled_at, employee:profiles!shifts_user_id_fkey(id, name)';

export async function listMyShifts(db: Db, userId: string, from: string, to: string) {
  return unwrap(
    await db
      .from('shifts')
      .select('id, planned_start, planned_end, location')
      .eq('user_id', userId)
      .is('cancelled_at', null)
      .gte('planned_start', dayStart(from))
      .lt('planned_start', dayStart(addDays(to, 1)))
      .order('planned_start'),
  );
}

export async function listShifts(db: Db, { employee_id, week }: ListShiftsQuery) {
  const from = weekStart(week);
  let request = db
    .from('shifts')
    .select(COLUMNS)
    .gte('planned_start', dayStart(from))
    .lt('planned_start', dayStart(addDays(from, 7)))
    .order('planned_start')
    .order('id');
  if (employee_id) request = request.eq('user_id', employee_id);
  return { week_start: from, items: unwrap(await request) };
}

export async function createShift(db: Db, input: CreateShiftInput) {
  return unwrap(await db.from('shifts').insert(input).select(COLUMNS).single());
}

export async function updateShift(db: Db, id: string, input: UpdateShiftInput) {
  const { cancelled, ...fields } = input;
  const changes =
    cancelled === undefined
      ? fields
      : { ...fields, cancelled_at: cancelled ? new Date().toISOString() : null };

  const shift = unwrap(
    await db.from('shifts').update(changes).eq('id', id).select(COLUMNS).maybeSingle(),
  );
  if (!shift) throw notFound('Shift');
  return shift;
}
