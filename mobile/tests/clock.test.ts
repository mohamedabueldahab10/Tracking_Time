import { describe, expect, it } from 'vitest';
import type { Break, BreakRule, Shift, TimeEntry } from '../src/api/types';
import { checkBreaks, dialSegments, measure } from '../src/features/clock/math';
import { groupWeeks } from '../src/features/history/group-weeks';
import { planReminders } from '../src/features/reminders/plan-reminders';
import { cairoDay, formatClock, formatMinutes, formatTime, weekStart } from '../src/lib/time';

const at = (time: string) => `2026-12-16T${time}:00+02:00`;
const ms = (time: string) => Date.parse(at(time));
const MINUTE = 60_000;
const RULES: BreakRule[] = [
  { min_work_minutes: 360, required_break_minutes: 30 },
  { min_work_minutes: 540, required_break_minutes: 45 },
];

const pause = (from: string, to: string | null): Break => ({
  id: from, start_at: at(from), end_at: to && at(to),
});
const entry = (from: string, to: string | null, breaks: Break[] = []): TimeEntry => ({
  id: from, day: '2026-12-16', clock_in: at(from), clock_out: to && at(to), status: 'pending',
  worked_minutes: 0, break_minutes: 0, required_break_minutes: 0, break_deduction_minutes: 0,
  late_minutes: 0, breaks, shift: null, correction_note: null,
});
const SHIFT: Shift = {
  id: 's', planned_start: at('09:00'), planned_end: at('17:00'), location: 'Maadi Branch',
};

describe('measure', () => {
  it('stops the work timer during a break', () => {
    const running = entry('09:00', null, [pause('10:00', '10:10'), pause('12:00', null)]);
    const result = measure(running, ms('12:20'));
    expect(result.workMs).toBe(170 * MINUTE);
    expect(result.runningBreakMs).toBe(20 * MINUTE);
  });
});

describe('checkBreaks', () => {
  const check = (work: number, taken: number) => checkBreaks(RULES, work * MINUTE, taken * MINUTE);

  it('announces the next rule before it applies', () => {
    expect(check(300, 10)).toMatchObject({ required: 30, isDue: false, minutesLeft: 60, missing: 0 });
    expect(check(360, 0)).toMatchObject({ isDue: false, minutesLeft: 0 });
  });
  // The same numbers as apply_break_rules() gives in the database.
  it.each([
    [370, 0, 10], [400, 0, 30], [400, 20, 10], [400, 30, 0], [545, 30, 5], [600, 0, 45], [600, 45, 0],
  ])('takes off what the server takes off: %i min of work, %i min of break', (work, taken, missing) => {
    expect(check(work, taken)?.missing).toBe(missing);
  });
});

describe('dialSegments', () => {
  it('places work and breaks on the planned shift', () => {
    const { segments, plannedEnd } = dialSegments(
      [entry('09:00', null, [pause('11:00', '13:00')])], SHIFT, ms('15:00'),
    );
    expect(segments).toEqual([
      { kind: 'work', from: 0, to: 0.25 },
      { kind: 'break', from: 0.25, to: 0.5 },
      { kind: 'work', from: 0.5, to: 0.75 },
    ]);
    expect(plannedEnd).toBeNull();
  });
  it('grows for overtime and marks the planned end', () => {
    const { segments, plannedEnd } = dialSegments([entry('09:00', null)], SHIFT, ms('19:00'));
    expect(segments).toEqual([{ kind: 'work', from: 0, to: 1 }]);
    expect(plannedEnd).toBe(0.8);
  });
  it('is empty without a shift and without work', () => {
    expect(dialSegments([], null, ms('09:00')).segments).toEqual([]);
  });
});

describe('planReminders', () => {
  it('reminds before a shift, but not of one that has started', () => {
    expect(planReminders([SHIFT], null, RULES, ms('08:00'))).toMatchObject([{ at: ms('08:45') }]);
    expect(planReminders([SHIFT], null, RULES, ms('09:30'))).toEqual([]);
  });
  it('reminds 15 minutes before a break is due, and not after it was taken', () => {
    const now = ms('12:00');
    expect(planReminders([], entry('09:00', null), RULES, now)).toMatchObject([
      { at: ms('14:45'), title: 'Time for your break' },
    ]);
    const rested = entry('09:00', null, [pause('11:00', '11:30')]);
    expect(planReminders([], rested, RULES, now)).toEqual([]);
  });
});

describe('groupWeeks', () => {
  it('adds up each week from Sunday to Saturday', () => {
    const day = (value: string, worked: number, overtime = 0) => ({
      day: value, worked_minutes: worked, overtime_minutes: overtime, late_minutes: 0,
    });
    const weeks = groupWeeks([], [day('2026-12-12', 60), day('2026-12-13', 480), day('2026-12-17', 500, 20)]);
    expect(weeks).toMatchObject([
      { start: '2026-12-13', end: '2026-12-19', workedMinutes: 980, overtimeMinutes: 20 },
      { start: '2026-12-06', end: '2026-12-12', workedMinutes: 60, overtimeMinutes: 0 },
    ]);
    expect(weeks[0]?.data.map((item) => item.day)).toEqual(['2026-12-17', '2026-12-13']);
  });
});

describe('time', () => {
  it('shows Cairo time on a phone in any time zone', () => {
    expect(formatTime('2026-12-18T06:05:00Z')).toBe('08:05');
    expect(cairoDay('2026-12-17T22:30:00Z')).toBe('2026-12-18');
    expect(weekStart('2026-12-18')).toBe('2026-12-13');
  });
  it('formats durations', () => {
    expect(formatClock(3_909_999)).toBe('01:05:09');
    expect([formatMinutes(9), formatMinutes(60), formatMinutes(425)]).toEqual(['9 min', '1 h', '7 h 05 min']);
  });
});
