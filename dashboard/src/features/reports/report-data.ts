import type { ReportRow } from '../../api/types'
import { addDays, monthStart, weekStart } from '../../lib/time'

export type Period = 'week' | 'last-week' | 'month' | 'last-month'

export const PERIODS: { value: Period; label: string }[] = [
  { value: 'week', label: 'This week' },
  { value: 'last-week', label: 'Last week' },
  { value: 'month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
]

export function periodDates(period: Period, today: string): { from: string; to: string } {
  const week = weekStart(today)
  const month = monthStart(today)
  switch (period) {
    case 'week':
      return { from: week, to: today }
    case 'last-week':
      return { from: addDays(week, -7), to: addDays(week, -1) }
    case 'month':
      return { from: month, to: today }
    case 'last-month':
      return { from: monthStart(addDays(month, -1)), to: addDays(month, -1) }
  }
}

export type PersonTotal = { id: string; name: string; regular: number; overtime: number }

/** The whole period per person, most hours first. */
export function totalsByPerson(rows: ReportRow[]): PersonTotal[] {
  const people = new Map<string, PersonTotal>()
  for (const row of rows) {
    const person = people.get(row.user_id) ?? {
      id: row.user_id,
      name: row.name,
      regular: 0,
      overtime: 0,
    }
    person.regular += row.worked_minutes - row.overtime_minutes
    person.overtime += row.overtime_minutes
    people.set(row.user_id, person)
  }
  return [...people.values()].sort(
    (a, b) => b.regular + b.overtime - (a.regular + a.overtime) || a.name.localeCompare(b.name),
  )
}
