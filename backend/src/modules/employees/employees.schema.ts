import { z } from 'zod';

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export const updateEmployeeBody = z
  .object({
    name: z.string().trim().min(1).max(100),
    weekly_target_hours: z.number().min(0).max(80).multipleOf(0.5),
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field');

export type UpdateEmployeeInput = z.infer<typeof updateEmployeeBody>;
