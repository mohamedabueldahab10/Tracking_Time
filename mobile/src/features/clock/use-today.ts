import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { clockIn, clockOut, endBreak, getToday, startBreak } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { TimeEntry } from '../../api/types';
import { cairoDay } from '../../lib/time';
import { useSession } from '../auth/session';
import { withToken } from '../auth/with-token';

/**
 * Server time, updated every second. The difference to the phone's clock is kept,
 * so a wrong clock on the phone does not change the timer.
 */
function useServerNow(offset: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now + offset;
}

export function useToday() {
  const userId = useSession().session?.user.id;
  const query = useQuery({
    queryKey: ['today', userId],
    queryFn: async () => {
      const today = await withToken(getToday);
      return { ...today, offset: Date.parse(today.server_time) - Date.now() };
    },
    enabled: userId !== undefined,
    // Always checked when the app opens: the entry may have changed on another phone.
    staleTime: 0,
    refetchInterval: 60_000,
  });
  const now = useServerNow(query.data?.offset ?? 0);

  // A saved answer of an earlier day is only right while its entry still runs.
  const { data } = query;
  const isOld =
    data !== undefined && !data.open_entry && cairoDay(data.server_time) !== cairoDay(now);
  return { query, now, today: isOld ? undefined : data };
}

/** Clock in, clock out and breaks. Each one reloads what the screens show. */
export function useClockAction() {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (action: ClockAction) =>
      withToken((token): Promise<TimeEntry> => {
        switch (action.type) {
          case 'clock-in':
            return clockIn(token);
          case 'clock-out':
            return clockOut(token);
          case 'start-break':
            return startBreak(token, action.entryId);
          case 'end-break':
            return endBreak(token, action.breakId);
        }
      }),
    onSuccess: () => client.invalidateQueries(),
    onError: (error) => {
      // For example clocked in on another phone: show the real state.
      if (error instanceof ApiError && error.status === 409) void client.invalidateQueries();
    },
  });
}

export type ClockAction =
  | { type: 'clock-in' | 'clock-out' }
  | { type: 'start-break'; entryId: string }
  | { type: 'end-break'; breakId: string };
