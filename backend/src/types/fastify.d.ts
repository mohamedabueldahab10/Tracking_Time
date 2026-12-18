import type { Db } from '../lib/supabase.js';
import type { UserRole } from './database.js';

export type AuthUser = { id: string; email: string | null; role: UserRole };

declare module 'fastify' {
  interface FastifyRequest {
    /** Set by the authenticate hook. */
    user: AuthUser;
    /** Supabase client that carries the caller's JWT, so RLS applies. */
    db: Db;
  }
}
