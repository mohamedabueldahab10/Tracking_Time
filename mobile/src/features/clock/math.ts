import type { Break, BreakRule, Shift, TimeEntry } from '../../api/types';

const MINUTE = 60_000;
const start = (item: Break) => Date.parse(item.start_at);
const end = (item: Break, now: number) => (item.end_at ? Date.parse(item.end_at) : now);

/** The running timer. The server calculates the final values at clock-out. */
export function measure(entry: TimeEntry, now: number) {
  const until = entry.clock_out ? Date.parse(entry.clock_out) : now;
  const breakMs = entry.breaks.reduce((sum, item) => sum + end(item, now) - start(item), 0);
  const running = entry.breaks.find((item) => item.end_at === null);
  return {
    breakMs,
    workMs: Math.max(0, until - Date.parse(entry.clock_in) - breakMs),
    runningBreak: running ?? null,
    runningBreakMs: running ? Math.max(0, now - start(running)) : 0,
  };
}

/**
 * The break rule to show: the strictest one that already applies, or else the next
 * one. "missing" is what would be taken off the paid time at this moment, with the
 * same calculation as apply_break_rules() in the database.
 */
export function checkBreaks(rules: BreakRule[], workMs: number, breakMs: number) {
  const work = Math.floor(workMs / MINUTE);
  const taken = Math.floor(breakMs / MINUTE);
  const sorted = [...rules].sort((a, b) => a.min_work_minutes - b.min_work_minutes);
  const applies = sorted.filter((rule) => work > rule.min_work_minutes);
  const rule = applies.at(-1) ?? sorted[0];
  if (!rule) return null;

  const missing = Math.max(
    0,
    ...applies.map((item) =>
      Math.min(item.required_break_minutes - taken, work - item.min_work_minutes),
    ),
  );
  return {
    afterMinutes: rule.min_work_minutes,
    required: rule.required_break_minutes,
    taken,
    isDue: applies.length > 0 && taken < rule.required_break_minutes,
    missing,
    /** Work left until the rule applies. Zero when it already does. */
    minutesLeft: Math.max(0, rule.min_work_minutes - work),
  };
}

export type Segment = { kind: 'work' | 'break'; from: number; to: number };

const DEFAULT_DAY_MS = 8 * 60 * MINUTE;

/**
 * The day as parts of a circle, from 0 to 1. The circle is the planned shift, and
 * grows when the work starts earlier or ends later than planned.
 */
export function dialSegments(
  entries: TimeEntry[],
  shift: Shift | null,
  now: number,
): { segments: Segment[]; plannedEnd: number | null } {
  const starts = entries.map((entry) => Date.parse(entry.clock_in));
  const ends = entries.map((entry) => (entry.clock_out ? Date.parse(entry.clock_out) : now));
  const from = Math.min(...starts, shift ? Date.parse(shift.planned_start) : Infinity);
  if (!Number.isFinite(from)) return { segments: [], plannedEnd: null };

  const planned = shift ? Date.parse(shift.planned_end) : null;
  const to = Math.max(...ends, planned ?? from + DEFAULT_DAY_MS);
  const at = (time: number) => (time - from) / (to - from);

  const segments: Segment[] = [];
  for (const entry of entries) {
    let cursor = Date.parse(entry.clock_in);
    const last = entry.clock_out ? Date.parse(entry.clock_out) : now;
    for (const item of entry.breaks) {
      segments.push({ kind: 'work', from: at(cursor), to: at(start(item)) });
      segments.push({ kind: 'break', from: at(start(item)), to: at(end(item, now)) });
      cursor = end(item, now);
    }
    segments.push({ kind: 'work', from: at(cursor), to: at(last) });
  }
  return {
    segments: segments.filter((segment) => segment.to > segment.from),
    plannedEnd: planned !== null && planned < to ? at(planned) : null,
  };
}
