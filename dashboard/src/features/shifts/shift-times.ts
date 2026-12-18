import type { Shift } from '../../api/types'
import { addDays, cairoDay, formatTime, fromLocalInput, minutesBetween } from '../../lib/time'

const MAX_MINUTES = 16 * 60

export type ShiftDraft = { userId: string; day: string; start: string; end: string; location: string }

export const toShiftDraft = (shift: Shift): ShiftDraft => ({
  userId: shift.user_id,
  day: cairoDay(shift.planned_start),
  start: formatTime(shift.planned_start),
  end: formatTime(shift.planned_end),
  location: shift.location,
})

/** An end that is not after the start means the next day, for example 22:00 to 06:00. */
export const endsNextDay = ({ start, end }: Pick<ShiftDraft, 'start' | 'end'>) =>
  start !== '' && end !== '' && end <= start

/** The two moments of a shift, or null when it would be longer than 16 hours. */
export function toPlannedTimes(draft: ShiftDraft) {
  const endDay = endsNextDay(draft) ? addDays(draft.day, 1) : draft.day
  const planned_start = fromLocalInput(`${draft.day}T${draft.start}`)
  const planned_end = fromLocalInput(`${endDay}T${draft.end}`)
  return minutesBetween(planned_start, planned_end) > MAX_MINUTES
    ? null
    : { planned_start, planned_end }
}

export const plannedMinutes = (shifts: Shift[]) =>
  shifts
    .filter((shift) => !shift.cancelled_at)
    .reduce((total, shift) => total + minutesBetween(shift.planned_start, shift.planned_end), 0)
