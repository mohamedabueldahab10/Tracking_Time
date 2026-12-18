import { unwrap } from './errors.js';

const PAGE_SIZE = 1000;

type Page<T> = PromiseLike<{ data: T[] | null; error: { code?: string; message: string } | null }>;

/**
 * Reads every row. Supabase returns at most 1000 rows per request, so a long
 * report would otherwise be cut off without any error.
 */
export async function fetchAll<T>(getPage: (from: number, to: number) => Page<T>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = unwrap(await getPage(from, from + PAGE_SIZE - 1));
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}
