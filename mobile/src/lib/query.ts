import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from 'expo-network';
import Storage from 'expo-sqlite/kv-store';
import { AppState } from 'react-native';
import { ApiError } from '../api/errors';

const WEEK_MS = 7 * 86_400_000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: WEEK_MS,
      // Answers like "not allowed" do not change on a second try.
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status < 500),
    },
  },
});

/** Keeps the last answers on the phone, so the shifts open without a network. */
export const persistOptions = {
  persister: createAsyncStoragePersister({ storage: Storage, key: 'query-cache' }),
  maxAge: WEEK_MS,
};

const isOnline = ({ isConnected, isInternetReachable }: NetworkState) =>
  isConnected !== false && isInternetReachable !== false;

onlineManager.setEventListener((setOnline) => {
  void getNetworkStateAsync().then((state) => setOnline(isOnline(state)));
  const subscription = addNetworkStateListener((state) => setOnline(isOnline(state)));
  return () => subscription.remove();
});

focusManager.setEventListener((setFocused) => {
  const subscription = AppState.addEventListener('change', (state) =>
    setFocused(state === 'active'),
  );
  return () => subscription.remove();
});
