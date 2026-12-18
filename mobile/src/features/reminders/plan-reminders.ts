import type { BreakRule, Shift, TimeEntry } from '../../api/types';
import { formatTime } from '../../lib/time';
import { checkBreaks, measure } from '../clock/math';

const MINUTE = 60_000;
const BEFORE_SHIFT = 15 * MINUTE;
const BEFORE_BREAK = 15 * MINUTE;

export type Reminder = { at: number; title: string; body: string };

/** What to remind of: each planned shift, and the break of the running entry. */
export function planReminders(
  shifts: Shift[],
  entry: TimeEntry | null,
  rules: BreakRule[],
  now: number,
): Reminder[] {
  const reminders = shifts.map(
    (shift): Reminder => ({
      at: Date.parse(shift.planned_start) - BEFORE_SHIFT,
      title: `Your shift starts at ${formatTime(shift.planned_start)}`,
      body: `${shift.location}. Clock in when you arrive.`,
    }),
  );

  if (entry) {
    const { workMs, breakMs, runningBreak } = measure(entry, now);
    const check = checkBreaks(rules, workMs, breakMs);
    // While a break runs, the work stands still and the moment is not known yet.
    if (check && !runningBreak && check.taken < check.required) {
      reminders.push({
        at: now + check.minutesLeft * MINUTE - BEFORE_BREAK,
        title: 'Time for your break',
        body: `Take ${check.required - check.taken} min so that no working time is taken off.`,
      });
    }
  }
  return reminders.filter((reminder) => reminder.at > now);
}
