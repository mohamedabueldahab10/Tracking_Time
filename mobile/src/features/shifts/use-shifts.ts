import { useQuery } from '@tanstack/react-query';
import { getMyShifts } from '../../api/client';
import { useSession } from '../auth/session';
import { withToken } from '../auth/with-token';

/** Planned shifts of the next two weeks. */
export function useShifts() {
  const userId = useSession().session?.user.id;
  return useQuery({
    queryKey: ['shifts', userId],
    queryFn: () => withToken(getMyShifts),
    enabled: userId !== undefined,
  });
}
