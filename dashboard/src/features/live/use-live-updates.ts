import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { LIVE_KEYS } from '../../api/queries'
import { supabase } from '../../lib/supabase'

const FALLBACK_MS = 60_000

/**
 * Loads the live data again when an entry or a break changes. Row level security
 * applies, so only managers receive the events of other people. Also reloads every
 * minute, because running hours grow without any change in the database.
 */
export function useLiveUpdates(): boolean {
  const client = useQueryClient()
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const refresh = () => {
      for (const key of LIVE_KEYS) void client.invalidateQueries({ queryKey: [key] })
    }
    const channel = supabase
      .channel('live-time')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'time_entries' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'breaks' }, refresh)
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED')
        // Catches up with everything that happened while the connection was away.
        if (status === 'SUBSCRIBED') refresh()
      })
    const timer = setInterval(refresh, FALLBACK_MS)

    return () => {
      clearInterval(timer)
      void supabase.removeChannel(channel)
    }
  }, [client])

  return connected
}
