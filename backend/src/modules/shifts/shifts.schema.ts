import { z } from 'zod';
import { isValidPeriod, periodMessage } from '../../lib/schemas.js';
import { addDays, cairoDay } from '../../lib/time.js';

const MAX_SHIFT_MS = 16 * 3_600_000;

const fields = {
  user_id: z.uuid(),
  planned_start: z.iso.datetime({ offset: true }),
  planned_end: z.iso.datetime({ offset: true }),
  location: z.string().trim().min(1).max(100),
};

export const createShiftBody = z.object(fields).refine(
  ({ planned_start, planned_end }) => {
    const length = Date.parse(planned_end) - Date.parse(planned_start);
    return length > 0 && length <= MAX_SHIFT_MS;
  },
  { message: 'Must be after planned_start, at most 16 hours later', path: ['planned_end'] },
);

export const updateShiftBody = z
  .object({ ...fields, cancelled: z.boolean() })
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field');

export const myShiftsQuery = z
  .object({
    from: z.iso.date().default(() => cairoDay()),
    to: z.iso.date().default(() => addDays(cairoDay(), 13)),
  })
  .refine(isValidPeriod, periodMessage);

export const listShiftsQuery = z.object({
  employee_id: z.uuid().optional(),
  /** Any day of the week to show. */
  week: z.iso.date().default(() => cairoDay()),
});

export type CreateShiftInput = z.infer<typeof createShiftBody>;
export type UpdateShiftInput = z.infer<typeof updateShiftBody>;
export type ListShiftsQuery = z.infer<typeof listShiftsQuery>;
