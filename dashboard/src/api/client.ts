import { toast } from 'sonner'
import { env } from '../lib/env'
import { supabase } from '../lib/supabase'

/** A message from the server, or a connection problem. Safe to show to the user. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'

const SLOW_MS = 5_000
const SLOW_TOAST = 'slow-server'
let slowRequests = 0

/** A free server sleeps when nobody uses it, so explain a long first wait. */
function watchSlowRequest(): () => void {
  let isSlow = false
  const timer = setTimeout(() => {
    isSlow = true
    slowRequests += 1
    toast.loading('The server is waking up. This can take a minute.', { id: SLOW_TOAST })
  }, SLOW_MS)
  return () => {
    clearTimeout(timer)
    if (!isSlow) return
    slowRequests -= 1
    if (slowRequests === 0) toast.dismiss(SLOW_TOAST)
  }
}

async function send(path: string, method: string, body?: unknown): Promise<Response> {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new ApiError(401, 'Sign in to continue')

  const stopWatching = watchSlowRequest()
  let response: Response
  try {
    response = await fetch(`${env.apiUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  } catch {
    throw new ApiError(0, 'No connection to the server. Check your internet and try again.')
  } finally {
    stopWatching()
  }
  if (response.ok) return response

  const error = (await response.json().catch(() => null)) as { message?: string } | null
  if (response.status === 401) await supabase.auth.signOut({ scope: 'local' })
  throw new ApiError(response.status, error?.message ?? 'Something went wrong. Please try again.')
}

/** Builds "?a=1&b=2" and leaves out empty values. */
export function toQuery(values: Record<string, string | number>): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (value !== '') query.set(key, String(value))
  }
  return `?${query}`
}

export const get = async <T>(path: string) => (await (await send(path, 'GET')).json()) as T
export const post = async <T>(path: string, body?: unknown) =>
  (await (await send(path, 'POST', body)).json()) as T
export const patch = async <T>(path: string, body?: unknown) =>
  (await (await send(path, 'PATCH', body)).json()) as T

/** Saves a file from a protected route, which a plain link cannot do. */
export async function download(path: string, fileName: string): Promise<void> {
  const url = URL.createObjectURL(await (await send(path, 'GET')).blob())
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
