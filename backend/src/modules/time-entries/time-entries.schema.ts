import { z } from 'zod';
import { isValidPeriod, pagination, periodMessage } from '../../lib/schemas.js';
import { addDays, cairoDay } from '../../lib/time.js';

const dateTime = z.iso.datetime({ offset: true });

const period = { from: z.iso.date().optional(), to: z.iso.date().optional() };

export const myEntriesQuery = z
  .object({ ...pagination, ...period })
  .refine(isValidPeriod, periodMessage);

export const myDaysQuery = z
  .object({
    from: z.iso.date().default(() => addDays(cairoDay(), -27)),
    to: z.iso.date().default(() => cairoDay()),
  })
  .refine(isValidPeriod, periodMessage);

export const listEntriesQuery = z
  .object({
    ...pagination,
    ...period,
    employee_id: z.uuid().optional(),
    /** "open" is a running entry. "pending" is closed and waits for a manager. */
    status: z.enum(['open', 'pending', 'corrected', 'approved']).optional(),
  })
  .refine(isValidPeriod, periodMessage);

export const correctEntryBody = z.object({
  clock_in: dateTime,
  clock_out: dateTime,
  note: z.string().trim().min(3).max(500),
  /** Leave out to keep the breaks. A list replaces all of them. */
  breaks: z
    .array(z.object({ start_at: dateTime, end_at: dateTime }))
    .max(20)
    .optional(),
});

export type MyEntriesQuery = z.infer<typeof myEntriesQuery>;
export type ListEntriesQuery = z.infer<typeof listEntriesQuery>;
export type CorrectEntryInput = z.infer<typeof correctEntryBody>;
