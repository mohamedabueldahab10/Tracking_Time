import { onlineManager } from '@tanstack/react-query';
import { useState } from 'react';

/** Pull-to-refresh. Offline it does nothing, because the request would only wait. */
export function useRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  return {
    refreshing,
    onRefresh: () => {
      if (!onlineManager.isOnline()) return;
      setRefreshing(true);
      void refetch().finally(() => setRefreshing(false));
    },
  };
}
