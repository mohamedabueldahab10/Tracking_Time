import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';
import type { Database } from '../types/database.js';

export type Db = SupabaseClient<Database>;

const stateless = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
} as const;

/**
 * Anonymous client. Auth calls keep the session on the client instance, so each
 * sign-in needs a fresh one: sharing it would leak one user's session to another.
 */
export const createAnonClient = (): Db =>
  createClient<Database>(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, stateless);

/** Client that acts as the caller: every query goes through RLS. */
export const createUserClient = (token: string): Db =>
  createClient<Database>(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    ...stateless,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
