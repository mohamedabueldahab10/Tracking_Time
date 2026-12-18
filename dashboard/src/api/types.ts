import type { Group } from '../lib/time'

export type Employee = {
  id: string
  name: string
  role: 'employee' | 'manager' | 'admin'
  weekly_target_hours: number
  avatar_url: string | null
}

export type Break = { id: string; start_at: string; end_at: string | null }

type PlannedShift = { id: string; planned_start: string; planned_end: string; location: string }

export type Shift = PlannedShift & {
  user_id: string
  cancelled_at: string | null
  employee: { id: string; name: string }
}

export type ShiftInput = Pick<Shift, 'user_id' | 'planned_start' | 'planned_end' | 'location'>

export type Entry = {
  id: string
  user_id: string
  employee_name: string
  day: string
  clock_in: string
  /** Null while the entry is running. */
  clock_out: string | null
  status: 'pending' | 'corrected' | 'approved'
  worked_minutes: number
  break_minutes: number
  required_break_minutes: number
  break_deduction_minutes: number
  late_minutes: number
  breaks: Break[]
  shift: PlannedShift | null
  correction_note: string | null
}

export type Correction = {
  clock_in: string
  clock_out: string
  note: string
  /** Left out when the breaks stay the same. */
  breaks?: { start_at: string; end_at: string }[]
}

type Snapshot = Pick<Entry, 'clock_in' | 'clock_out' | 'status'> & {
  breaks: Pick<Break, 'start_at' | 'end_at'>[]
}

export type Change = {
  id: number
  action: 'corrected' | 'approved'
  note: string | null
  before: Snapshot
  after: Snapshot
  created_at: string
  actor: { id: string; name: string }
}

export type Page<T> = { items: T[]; page: number; limit: number; total: number }

export type EntryFilters = {
  employee: string
  from: string
  to: string
  status: string
  page: string
}

export type Summary = {
  clocked_in_now: number
  on_break_now: number
  week_minutes: number
  week_overtime_minutes: number
  late_today: number
  pending_entries: number
}

export type BoardRow = {
  id: string
  user_id: string
  employee_name: string
  avatar_url: string | null
  clock_in: string
  late_minutes: number
  shift: PlannedShift | null
  on_break_since: string | null
}

export type ReportFilters = { from: string; to: string; group: Group; employee: string }

export type ReportRow = {
  period_start: string
  user_id: string
  name: string
  worked_minutes: number
  overtime_minutes: number
  late_arrivals: number
  late_minutes: number
  days_worked: number
}

export type Report = {
  totals: Pick<ReportRow, 'worked_minutes' | 'overtime_minutes' | 'late_arrivals'>
  rows: ReportRow[]
}
