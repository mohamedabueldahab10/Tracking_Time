import { createClient } from '@supabase/supabase-js'
import { env } from './env'

/** Used for sign-in and the live feed only. All data goes through the backend. */
export const supabase = createClient(env.supabaseUrl, env.supabaseAnonKey)
