import type { FastifyRequest } from 'fastify';
import { forbidden, unauthorized } from '../lib/errors.js';
import type { UserRole } from '../types/database.js';
import { createAnonClient, createUserClient } from '../lib/supabase.js';

// Never signed in: it only verifies tokens, and caches the project's signing keys.
const verifier = createAnonClient();

const isRole = (value: unknown): value is UserRole =>
  value === 'employee' || value === 'manager' || value === 'admin';

/** onRequest: verifies the JWT, then sets request.user and request.db. */
export async function authenticate(request: FastifyRequest): Promise<void> {
  const token = request.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) throw unauthorized();

  const { data, error } = await verifier.auth.getClaims(token).catch(() => ({
    data: null,
    error: new Error('Malformed token'),
  }));
  if (error || !data || data.claims.role !== 'authenticated') {
    throw unauthorized('Your session is invalid or has expired');
  }

  const { claims } = data;
  if (claims.user_role === undefined) {
    request.log.warn('JWT has no user_role claim: enable custom_access_token_hook in Supabase');
  }

  request.user = {
    id: claims.sub,
    email: claims.email ?? null,
    role: isRole(claims.user_role) ? claims.user_role : 'employee',
  };
  request.db = createUserClient(token);
}

/** onRequest for admin routes. RLS enforces the same rule in the database. */
export async function requireManager(request: FastifyRequest): Promise<void> {
  await authenticate(request);
  if (request.user.role === 'employee') throw forbidden('Managers only');
}
