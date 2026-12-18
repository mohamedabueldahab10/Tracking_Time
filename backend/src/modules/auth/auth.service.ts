import type { AuthError, Session } from '@supabase/supabase-js';
import { env } from '../../config/env.js';
import { AppError, notFound, unwrap } from '../../lib/errors.js';
import { createAnonClient, type Db } from '../../lib/supabase.js';
import type { AuthUser } from '../../types/fastify.js';
import { withAvatarLinks } from '../employees/avatars.js';
import type { LoginInput, RegisterInput } from './auth.schema.js';

const toSession = (session: Session) => ({
  token: session.access_token,
  expires_at: new Date(Date.now() + session.expires_in * 1000).toISOString(),
});

function fromAuthError(error: AuthError): Error {
  switch (error.code) {
    case 'invalid_credentials':
      return new AppError(401, 'INVALID_CREDENTIALS', 'Wrong email or password');
    case 'email_not_confirmed':
      return new AppError(403, 'EMAIL_NOT_CONFIRMED', 'Confirm your email first');
    case 'user_already_exists':
    case 'email_exists':
      return new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
    case 'weak_password':
      return new AppError(422, 'WEAK_PASSWORD', 'Choose a stronger password');
    case 'email_address_invalid':
      return new AppError(422, 'INVALID_EMAIL', 'This email address cannot be used');
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return new AppError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Try again later');
    default:
      return new Error(`Auth error ${error.code ?? ''}: ${error.message}`);
  }
}

/** New accounts are always employees: the role is set by a database trigger. */
export async function register({ name, email, password }: RegisterInput) {
  const { data, error } = await createAnonClient().auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  if (error) throw fromAuthError(error);

  // No session means that the project requires email confirmation.
  return {
    needs_confirmation: data.session === null,
    session: data.session ? toSession(data.session) : null,
  };
}

export async function login(input: LoginInput) {
  const { data, error } = await createAnonClient().auth.signInWithPassword(input);
  if (error) throw fromAuthError(error);
  return toSession(data.session);
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await createAnonClient().auth.resetPasswordForEmail(email, {
    redirectTo: `${env.DASHBOARD_URL}/reset-password`,
  });
  if (error) throw fromAuthError(error);
}

export async function getProfile(db: Db, user: AuthUser) {
  const profile = unwrap(
    await db
      .from('profiles')
      .select('id, name, role, weekly_target_hours, avatar_path')
      .eq('id', user.id)
      .maybeSingle(),
  );
  if (!profile) throw notFound('Profile');
  const [linked] = await withAvatarLinks(db, [profile]);
  return { ...linked, email: user.email };
}
