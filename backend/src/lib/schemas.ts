import { z } from 'zod';

export const idParams = z.object({ id: z.uuid() });

export const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

const MAX_DAYS = 366;
const DAY_MS = 86_400_000;

type Period = { from?: string | undefined; to?: string | undefined };

/** True when the period is in order and not longer than a year. */
export function isValidPeriod({ from, to }: Period): boolean {
  if (!from || !to) return true;
  const days = (Date.parse(to) - Date.parse(from)) / DAY_MS;
  return days >= 0 && days < MAX_DAYS;
}

export const periodMessage = {
  message: '"from" must be before "to", and the period at most 366 days',
  path: ['to'],
};
