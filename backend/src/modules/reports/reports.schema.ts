import { z } from 'zod';
import { isValidPeriod, periodMessage } from '../../lib/schemas.js';
import { cairoDay, weekStart } from '../../lib/time.js';

export const reportQuery = z
  .object({
    from: z.iso.date().default(() => weekStart(cairoDay())),
    to: z.iso.date().default(() => cairoDay()),
    group: z.enum(['day', 'week', 'month']).default('day'),
    employee_id: z.uuid().optional(),
  })
  .refine(isValidPeriod, periodMessage);

export type ReportQuery = z.infer<typeof reportQuery>;
