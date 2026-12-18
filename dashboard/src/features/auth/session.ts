import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'
import { supabase } from '../../lib/supabase'
import { isManager } from './role'

export type SessionState = { loading: boolean; session: Session | null }

export const SessionContext = createContext<SessionState>({ loading: true, session: null })

export const useSession = () => useContext(SessionContext)

/** Returns an error message, or null when a manager is signed in. */
export async function signIn(email: string, password: string): Promise<string | null> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    return error.code === 'invalid_credentials'
      ? 'Wrong email or password.'
      : 'Sign-in did not work. Check your connection and try again.'
  }
  if (isManager(data.session.access_token)) return null
  await supabase.auth.signOut({ scope: 'local' })
  return 'This dashboard is for managers. Employees use the mobile app.'
}
