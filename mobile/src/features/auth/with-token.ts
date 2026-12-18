import { ApiError } from '../../api/errors';
import { getSession, signOut } from './session';

/** Runs a request with the current token, and signs out when the server refuses it. */
export async function withToken<T>(run: (token: string) => Promise<T>): Promise<T> {
  const session = getSession();
  if (!session) throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue');
  try {
    return await run(session.token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && getSession() === session) {
      await signOut('expired');
    }
    throw error;
  }
}
