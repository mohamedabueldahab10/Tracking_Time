import type { BoardRow } from '../../api/types'

type Segment = { kind: 'late' | 'work' | 'break'; left: number; width: number }

/**
 * Places the time so far on a line from the planned start to the planned end, in
 * percent. The line grows when somebody starts earlier or stays longer.
 */
export function shiftBar(row: BoardRow, now: number): Segment[] {
  if (!row.shift) return []
  const plannedStart = Date.parse(row.shift.planned_start)
  const clockIn = Date.parse(row.clock_in)
  const start = Math.min(plannedStart, clockIn)
  const end = Math.max(Date.parse(row.shift.planned_end), now)
  const breakStart = row.on_break_since ? Date.parse(row.on_break_since) : now

  const segment = (kind: Segment['kind'], from: number, to: number): Segment => ({
    kind,
    left: ((from - start) / (end - start)) * 100,
    width: (Math.max(0, to - from) / (end - start)) * 100,
  })
  return [
    ...(row.late_minutes > 0 ? [segment('late', plannedStart, clockIn)] : []),
    segment('work', clockIn, breakStart),
    ...(row.on_break_since ? [segment('break', breakStart, now)] : []),
  ]
}
