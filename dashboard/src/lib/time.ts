/** Shifts, days and weeks use Cairo time, whatever time zone the computer has. */
const TIME_ZONE = 'Africa/Cairo'

const format = (locale: string, options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat(locale, { timeZone: TIME_ZONE, ...options })
  return (at: Instant) => formatter.format(new Date(at))
}

type Instant = string | number | Date

const dayFormat = format('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' })

/** Calendar day in Cairo, as YYYY-MM-DD. */
export const cairoDay = (at: Instant = Date.now()) => dayFormat(at)
export const formatTime = format('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
export const formatDay = format('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
export const formatLongDay = format('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const formatShortDate = format('en-GB', { day: 'numeric', month: 'short' })
const formatMonth = format('en-GB', { month: 'long', year: 'numeric' })
const formatWeekday = format('en-GB', { weekday: 'short' })

/** Noon keeps a calendar day on the same day in every time zone. */
export const noon = (day: string) => `${day}T12:00:00Z`
export const weekdayOf = (day: string) => formatWeekday(noon(day))
export const dateOf = (day: string) => formatShortDate(noon(day))

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

/** The Sunday on or before a day. A working week starts on Sunday. */
export const weekStart = (day: string) => addDays(day, -new Date(`${day}T00:00:00Z`).getUTCDay())
export const monthStart = (day: string) => `${day.slice(0, 7)}-01`

/** "13 Dec to 19 Dec" */
export const formatWeek = (start: string) => `${dateOf(start)} to ${dateOf(addDays(start, 6))}`

export type Group = 'day' | 'week' | 'month'

/** The name of one line of a report. */
export function formatPeriod(start: string, group: Group): string {
  if (group === 'month') return formatMonth(noon(start))
  return group === 'week' ? formatWeek(start) : formatDay(noon(start))
}

/** "2026-12-18T09:30" in Cairo time, the format of a datetime-local input. */
export const toLocalInput = (at: string | null) =>
  at ? `${cairoDay(at)}T${formatTime(at)}` : ''

/** The moment at which a clock in Cairo shows this "YYYY-MM-DDTHH:MM". */
export function fromLocalInput(local: string): string {
  const asUtc = new Date(`${local}:00Z`)
  const shown = new Date(`${toLocalInput(asUtc.toISOString())}:00Z`)
  return new Date(2 * asUtc.getTime() - shown.getTime()).toISOString()
}

export const minutesBetween = (start: Instant, end: Instant) =>
  Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 60_000)

/** "7 h 05 min" */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')} min`
}

/** "07:05:09" for a running timer. */
export function formatClock(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000))
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}
