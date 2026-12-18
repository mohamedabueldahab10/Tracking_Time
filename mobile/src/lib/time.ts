/** Shifts are planned in Cairo time, whatever time zone the phone uses. */
const TIME_ZONE = 'Africa/Cairo';

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const longDayFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const dayNumberFormat = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric' });
const monthFormat = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, month: 'short' });
const weekdayFormat = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, weekday: 'long' });

type Instant = string | number | Date;

/** Calendar day in Cairo, as YYYY-MM-DD. */
export const cairoDay = (at: Instant) => dayFormat.format(new Date(at));
export const formatTime = (at: Instant) => timeFormat.format(new Date(at));
export const formatLongDay = (at: Instant) => longDayFormat.format(new Date(at));

export const formatDayNumber = (at: Instant) => dayNumberFormat.format(new Date(at));
export const formatMonth = (at: Instant) => monthFormat.format(new Date(at));
export const formatWeekday = (at: Instant) => weekdayFormat.format(new Date(at));

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

/** The Sunday on or before a day. A working week starts on Sunday. */
export const weekStart = (day: string) =>
  addDays(day, -new Date(`${day}T00:00:00Z`).getUTCDay());

/** "13 Dec" for a calendar day. Noon keeps it on the same day in every time zone. */
export const formatDate = (day: string) =>
  `${formatDayNumber(`${day}T12:00:00Z`)} ${formatMonth(`${day}T12:00:00Z`)}`;

/** "7 h 05 min" */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')} min`;
}

/** "07:05:09" for a running timer. */
export function formatClock(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}
