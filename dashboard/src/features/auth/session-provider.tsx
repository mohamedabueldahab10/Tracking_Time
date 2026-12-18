import { useEffect, useState, type ReactNode } from 'react'
import { queryClient } from '../../lib/query'
import { supabase } from '../../lib/supabase'
import { SessionContext, type SessionState } from './session'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ loading: true, session: null })

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') queryClient.clear()
      setState({ loading: false, session })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return <SessionContext value={state}>{children}</SessionContext>
}
