import { useInfiniteQuery } from '@tanstack/react-query';
import { getMyDays, getMyEntries } from '../../api/client';
import { addDays, cairoDay, weekStart } from '../../lib/time';
import { useSession } from '../auth/session';
import { withToken } from '../auth/with-token';
import { groupWeeks } from './group-weeks';

const WEEKS = 4;
const MAX_PAGES = 13;

/** Loads whole weeks, so that each weekly total is complete. */
export function useHistory() {
  const userId = useSession().session?.user.id;
  const query = useInfiniteQuery({
    queryKey: ['history', userId],
    queryFn: ({ pageParam }) =>
      withToken(async (token) => {
        const from = addDays(weekStart(cairoDay(Date.now())), -7 * (WEEKS * (pageParam + 1) - 1));
        const to = addDays(from, WEEKS * 7 - 1);
        const [entries, days] = await Promise.all([
          getMyEntries(token, from, to),
          getMyDays(token, from, to),
        ]);
        return { from, entries: entries.items, days };
      }),
    initialPageParam: 0,
    getNextPageParam: (_last, pages) => (pages.length < MAX_PAGES ? pages.length : undefined),
    enabled: userId !== undefined,
  });

  const pages = query.data?.pages;
  return {
    query,
    weeks: pages && groupWeeks(pages.flatMap((p) => p.entries), pages.flatMap((p) => p.days)),
    loadedFrom: pages?.at(-1)?.from,
  };
}
