import * as SecureStore from 'expo-secure-store';
import { getMe } from '../../api/client';
import type { ApiSession, User } from '../../api/types';
import { queryClient } from '../../lib/query';
import { createStore } from '../../lib/store';

// Two entries, because SecureStore is meant for values up to about 2 KB.
const TOKEN_KEY = 'session-token';
const DETAILS_KEY = 'session-details';

export type Session = { token: string; expiresAt: string; user: User };
type State = { loading: boolean; session: Session | null; expired: boolean };

const store = createStore<State>({ loading: true, session: null, expired: false });

export const useSession = store.useValue;
export const getSession = () => store.get().session;

let expiryTimer: ReturnType<typeof setTimeout> | undefined;

function start(session: Session): void {
  clearTimeout(expiryTimer);
  expiryTimer = setTimeout(
    () => void signOut('expired'),
    Math.max(Date.parse(session.expiresAt) - Date.now(), 0),
  );
  store.set({ loading: false, session, expired: false });
}

export async function restoreSession(): Promise<void> {
  try {
    const [token, details] = await Promise.all([
      SecureStore.getItemAsync(TOKEN_KEY),
      SecureStore.getItemAsync(DETAILS_KEY),
    ]);
    if (token && details) {
      start({ token, ...(JSON.parse(details) as Omit<Session, 'token'>) });
      checkExpiry();
      return;
    }
  } catch {
    // Unreadable entries, for example after a restored backup: sign in again.
  }
  store.set({ loading: false, session: null, expired: false });
}

export async function openSession({ token, expires_at }: ApiSession): Promise<void> {
  const user = await getMe(token);
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await SecureStore.setItemAsync(DETAILS_KEY, JSON.stringify({ expiresAt: expires_at, user }));
  start({ token, expiresAt: expires_at, user });
}

/** Timers stop while the phone sleeps, so this also runs when the app is reopened. */
export function checkExpiry(): void {
  const session = getSession();
  if (session && Date.parse(session.expiresAt) <= Date.now()) void signOut('expired');
}

/** Updates the saved profile, for example after a new picture. */
export async function refreshUser(): Promise<void> {
  const session = getSession();
  if (!session) return;
  const user = await getMe(session.token);
  if (getSession() !== session) return;
  await SecureStore.setItemAsync(
    DETAILS_KEY,
    JSON.stringify({ expiresAt: session.expiresAt, user }),
  );
  store.set({ ...store.get(), session: { ...session, user } });
}

export async function signOut(reason: 'user' | 'expired' = 'user'): Promise<void> {
  clearTimeout(expiryTimer);
  store.set({ loading: false, session: null, expired: reason === 'expired' });
  queryClient.clear();
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY),
    SecureStore.deleteItemAsync(DETAILS_KEY),
  ]);
}
