import type { TimeEntry, WorkDay } from '../../api/types';
import { addDays, weekStart } from '../../lib/time';

export type HistoryDay = { day: string; entries: TimeEntry[]; overtimeMinutes: number };

export type HistoryWeek = {
  start: string;
  end: string;
  workedMinutes: number;
  overtimeMinutes: number;
  data: HistoryDay[];
};

/** Newest week first, and newest day first inside each week. */
export function groupWeeks(entries: TimeEntry[], days: WorkDay[]): HistoryWeek[] {
  const weeks = new Map<string, HistoryWeek>();

  for (const day of [...days].sort((a, b) => b.day.localeCompare(a.day))) {
    const start = weekStart(day.day);
    const week = weeks.get(start) ?? {
      start,
      end: addDays(start, 6),
      workedMinutes: 0,
      overtimeMinutes: 0,
      data: [],
    };
    weeks.set(start, week);
    week.workedMinutes += day.worked_minutes;
    week.overtimeMinutes += day.overtime_minutes;
    week.data.push({
      day: day.day,
      entries: entries.filter((entry) => entry.day === day.day),
      overtimeMinutes: day.overtime_minutes,
    });
  }
  return [...weeks.values()];
}
