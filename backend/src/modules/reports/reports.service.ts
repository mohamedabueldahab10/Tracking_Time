import { toCsv } from '../../lib/csv.js';
import { unwrap } from '../../lib/errors.js';
import { fetchAll } from '../../lib/paginate.js';
import type { Db } from '../../lib/supabase.js';
import { withAvatarLinks } from '../employees/avatars.js';
import type { ReportQuery } from './reports.schema.js';

/** The KPI cards of the dashboard. */
export async function getDashboard(db: Db) {
  return unwrap(await db.rpc('dashboard_summary'));
}

/** Who is clocked in right now. */
export async function getBoard(db: Db) {
  const rows = unwrap(
    await db
      .from('time_entry_details')
      .select('id, user_id, employee_name, employee_avatar_path, clock_in, late_minutes, breaks, shift')
      .is('clock_out', null)
      .order('clock_in'),
  );
  return withAvatarLinks(
    db,
    rows.map(({ breaks, employee_avatar_path, ...row }) => ({
      ...row,
      avatar_path: employee_avatar_path,
      on_break_since: breaks.find((item) => item.end_at === null)?.start_at ?? null,
    })),
  );
}

export async function getReport(db: Db, { from, to, group, employee_id }: ReportQuery) {
  const rows = await fetchAll((start, end) =>
    db
      .rpc('report_summary', {
        p_from: from,
        p_to: to,
        p_group: group,
        ...(employee_id ? { p_user_id: employee_id } : {}),
      })
      .order('period_start', { ascending: false })
      .order('name')
      .order('user_id')
      .range(start, end),
  );
  const sum = (key: 'worked_minutes' | 'overtime_minutes' | 'late_arrivals') =>
    rows.reduce((total, row) => total + row[key], 0);
  return {
    from,
    to,
    group,
    totals: {
      worked_minutes: sum('worked_minutes'),
      overtime_minutes: sum('overtime_minutes'),
      late_arrivals: sum('late_arrivals'),
    },
    rows,
  };
}

const hours = (minutes: number) => (minutes / 60).toFixed(2);
const PERIOD_TITLES = { day: 'Day', week: 'Week from', month: 'Month from' };

/** Builds the CSV and keeps a private copy of exactly what was downloaded. */
export async function exportReport(db: Db, userId: string, query: ReportQuery) {
  const { rows } = await getReport(db, query);
  const csv = toCsv(
    [
      PERIOD_TITLES[query.group], 'Employee', 'Days worked', 'Hours', 'Overtime hours',
      'Late arrivals', 'Minutes late',
    ],
    rows.map((row) => [
      row.period_start,
      row.name,
      row.days_worked,
      hours(row.worked_minutes),
      hours(row.overtime_minutes),
      row.late_arrivals,
      row.late_minutes,
    ]),
  );

  const fileName = `hours_${query.group}_${query.from}_${query.to}.csv`;
  const path = `${userId}/${Date.now()}_${fileName}`;
  const { error } = await db.storage
    .from('exports')
    .upload(path, Buffer.from(csv), { contentType: 'text/csv' });
  if (error) throw new Error(`Storage error: ${error.message}`);
  return { fileName, csv };
}
