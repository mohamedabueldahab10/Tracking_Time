import { describe, expect, it } from 'vitest';
import { toCsv } from '../src/lib/csv.js';
import { AppError, fromDbError } from '../src/lib/errors.js';
import { detectImage } from '../src/lib/image.js';
import { fetchAll } from '../src/lib/paginate.js';
import { isValidPeriod } from '../src/lib/schemas.js';
import { addDays, cairoDay, cairoInstant, formatCairo, weekStart } from '../src/lib/time.js';

describe('time', () => {
  it('uses the Cairo day, not the UTC day', () => {
    expect(cairoDay(new Date('2026-12-17T22:30:00Z'))).toBe('2026-12-18');
  });
  it('follows Egyptian summer time in both directions', () => {
    expect(cairoInstant('2026-12-18', '09:00').toISOString()).toBe('2026-12-18T07:00:00.000Z');
    expect(cairoInstant('2026-07-18', '09:00').toISOString()).toBe('2026-07-18T06:00:00.000Z');
    expect(formatCairo('2026-07-18T06:00:00Z')).toBe('2026-07-18 09:00');
  });
  it('starts a week on Sunday', () => {
    expect(weekStart('2026-12-18')).toBe('2026-12-13');
    expect(weekStart('2026-12-13')).toBe('2026-12-13');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('period', () => {
  it('rejects a reversed period and one longer than 366 days', () => {
    expect(isValidPeriod({ from: '2026-01-01', to: '2026-12-31' })).toBe(true);
    expect(isValidPeriod({ from: '2026-12-31', to: '2026-01-01' })).toBe(false);
    expect(isValidPeriod({ from: '2025-01-01', to: '2026-12-31' })).toBe(false);
  });
});

describe('database errors', () => {
  it('gives a readable answer for a raised name', () => {
    expect(fromDbError({ code: 'P0001', message: 'ALREADY_CLOCKED_IN' })).toMatchObject({
      statusCode: 409,
      code: 'ALREADY_CLOCKED_IN',
      message: 'You are already clocked in',
    });
  });
  it('keeps unknown errors internal', () => {
    expect(fromDbError({ code: 'P0001', message: 'secret detail' })).not.toBeInstanceOf(AppError);
  });
});

describe('csv', () => {
  it('escapes quotes and disarms formulas', () => {
    expect(toCsv(['A'], [['say "hi"'], ['=1+1'], [-5], [null]])).toBe(
      '\uFEFF"A"\r\n"say ""hi"""\r\n"\'=1+1"\r\n"-5"\r\n""\r\n',
    );
  });
});

describe('detectImage', () => {
  it('reads the content, not the file name', () => {
    expect(detectImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.extension).toBe('jpg');
    expect(detectImage(Buffer.from('<script>alert(1)</script>'))).toBeNull();
  });
});

describe('fetchAll', () => {
  it('reads past the 1000-row limit', async () => {
    const all = Array.from({ length: 2300 }, (_, index) => index);
    const rows = await fetchAll(async (from, to) => ({ data: all.slice(from, to + 1), error: null }));
    expect(rows).toEqual(all);
  });
});
