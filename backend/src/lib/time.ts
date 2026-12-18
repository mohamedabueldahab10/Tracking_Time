/** All working days and weeks use Cairo time. */
export const TIME_ZONE = 'Africa/Cairo';

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE });
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Calendar day in Cairo, as YYYY-MM-DD. */
export const cairoDay = (date: Date = new Date()): string => dayFormat.format(date);

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

/** Midnight in Cairo, as a literal that Postgres reads as timestamptz. */
export const dayStart = (day: string): string => `${day} 00:00:00 ${TIME_ZONE}`;

/** The Sunday on or before a day. A working week starts on Sunday. */
export const weekStart = (day: string): string =>
  addDays(day, -new Date(`${day}T00:00:00Z`).getUTCDay());

/** "2026-12-18 09:30" in Cairo time. */
export function formatCairo(iso: string): string {
  const parts = Object.fromEntries(
    dateTimeFormat.formatToParts(new Date(iso)).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
}

/** The moment at which a clock in Cairo shows this day and time. */
export function cairoInstant(day: string, time: string): Date {
  const asUtc = new Date(`${day}T${time}:00Z`);
  const shown = new Date(`${formatCairo(asUtc.toISOString()).replace(' ', 'T')}:00Z`);
  return new Date(2 * asUtc.getTime() - shown.getTime());
}
