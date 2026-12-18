import { describe, expect, it } from 'vitest'
import type { BoardRow, Entry, ReportRow } from '../src/api/types'
import { isManager } from '../src/features/auth/role'
import { toCorrection, toDraft } from '../src/features/entries/correction'
import { shiftBar } from '../src/features/live/shift-bar'
import { periodDates, totalsByPerson } from '../src/features/reports/report-data'
import { endsNextDay, toPlannedTimes } from '../src/features/shifts/shift-times'
import { cairoDay, formatPeriod, fromLocalInput, toLocalInput, weekStart } from '../src/lib/time'

const token = (claims: object) =>
  `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`

describe('isManager', () => {
  it('accepts managers and admins only', () => {
    expect(isManager(token({ user_role: 'manager', name: 'دينا??>>' }))).toBe(true)
    expect(isManager(token({ user_role: 'admin' }))).toBe(true)
    expect(isManager(token({ user_role: 'employee' }))).toBe(false)
    expect(isManager(token({}))).toBe(false)
    expect(isManager('broken')).toBe(false)
  })
})

describe('time', () => {
  it('reads and writes Cairo time, in winter and in summer', () => {
    expect(fromLocalInput('2026-12-18T09:30')).toBe('2026-12-18T07:30:00.000Z')
    expect(fromLocalInput('2026-07-01T09:30')).toBe('2026-07-01T06:30:00.000Z')
    expect(toLocalInput('2026-12-17T22:30:00Z')).toBe('2026-12-18T00:30')
    expect(cairoDay('2026-12-17T22:30:00Z')).toBe('2026-12-18')
  })
  it('starts a week on Sunday', () => {
    expect(weekStart('2026-12-18')).toBe('2026-12-13')
    expect(weekStart('2026-12-13')).toBe('2026-12-13')
    expect(formatPeriod('2026-12-27', 'week')).toBe('27 Dec to 2 Jan')
    expect(formatPeriod('2026-12-01', 'month')).toBe('December 2026')
  })
})

describe('toCorrection', () => {
  const entry = {
    clock_in: '2026-12-17T07:00:23.5+00:00',
    clock_out: '2026-12-17T15:00:41+00:00',
    breaks: [
      { id: 'b', start_at: '2026-12-17T10:00:12+00:00', end_at: '2026-12-17T10:30:05+00:00' },
    ],
  } as Entry
  const now = Date.parse('2026-12-18T08:00:00Z')
  const draft = { ...toDraft(entry), note: ' Forgot to clock out ' }

  it('keeps the seconds of unchanged times and leaves out unchanged breaks', () => {
    expect(toCorrection(entry, { ...draft, clockOut: '2026-12-17T17:30' }, now)).toEqual({
      clock_in: entry.clock_in,
      clock_out: '2026-12-17T15:30:00.000Z',
      note: 'Forgot to clock out',
    })
  })
  it('sends all breaks when one was removed', () => {
    expect(toCorrection(entry, { ...draft, breaks: [] }, now)).toMatchObject({ breaks: [] })
  })
  it('explains times that cannot be right', () => {
    const check = (values: object) => toCorrection(entry, { ...draft, ...values }, now)
    expect(check({ clockOut: '2026-12-17T08:00' })).toMatch('after the clock-in')
    expect(check({ clockOut: '2026-12-18T10:01' })).toMatch('future')
    expect(check({ clockIn: '2026-12-16T16:00' })).toMatch('24 hours')
    expect(check({ clockIn: '2026-12-17T12:10' })).toMatch('Every break')
  })
})

describe('shifts', () => {
  const draft = { userId: 'u', day: '2026-12-31', start: '22:00', end: '06:00', location: 'HQ' }
  it('plans a night shift into the next day', () => {
    expect(endsNextDay(draft)).toBe(true)
    expect(toPlannedTimes(draft)).toEqual({
      planned_start: '2026-12-31T20:00:00.000Z',
      planned_end: '2027-01-01T04:00:00.000Z',
    })
  })
  it('refuses more than 16 hours', () => {
    expect(toPlannedTimes({ ...draft, start: '08:00', end: '07:00' })).toBeNull()
  })
})

describe('shiftBar', () => {
  const row = {
    clock_in: '2026-12-18T07:30:00Z',
    late_minutes: 30,
    on_break_since: '2026-12-18T11:00:00Z',
    shift: { planned_start: '2026-12-18T07:00:00Z', planned_end: '2026-12-18T17:00:00Z' },
  } as BoardRow
  it('shows the late start, the work and the break', () => {
    expect(shiftBar(row, Date.parse('2026-12-18T12:00:00Z'))).toEqual([
      { kind: 'late', left: 0, width: 5 },
      { kind: 'work', left: 5, width: 35 },
      { kind: 'break', left: 40, width: 10 },
    ])
  })
  it('grows when somebody stays longer', () => {
    const [work] = shiftBar(
      { ...row, late_minutes: 0, clock_in: '2026-12-18T07:00:00Z', on_break_since: null },
      Date.parse('2026-12-18T19:00:00Z'),
    )
    expect(work).toEqual({ kind: 'work', left: 0, width: 100 })
  })
})

describe('reports', () => {
  it('finds the dates of each period', () => {
    expect(periodDates('week', '2026-12-18')).toEqual({ from: '2026-12-13', to: '2026-12-18' })
    expect(periodDates('last-week', '2027-01-01')).toEqual({ from: '2026-12-20', to: '2026-12-26' })
    expect(periodDates('last-month', '2027-01-15')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
  })
  it('adds up the hours of each person', () => {
    const row = (user_id: string, worked_minutes: number, overtime_minutes: number) =>
      ({ user_id, name: user_id, worked_minutes, overtime_minutes }) as ReportRow
    expect(totalsByPerson([row('a', 100, 0), row('b', 300, 60), row('a', 50, 10)])).toEqual([
      { id: 'b', name: 'b', regular: 240, overtime: 60 },
      { id: 'a', name: 'a', regular: 140, overtime: 10 },
    ])
  })
})
