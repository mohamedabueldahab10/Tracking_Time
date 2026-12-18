/**
 * Reads the token to choose what to show. This is not the security check: the API
 * and the database verify the token on every request.
 */
function roleOf(token: string): unknown {
  try {
    const payload = token.split('.')[1]?.replaceAll('-', '+').replaceAll('_', '/') ?? ''
    return (JSON.parse(atob(payload)) as { user_role?: unknown }).user_role
  } catch {
    return null
  }
}

/** Managers and admins have the same rights. */
export const isManager = (token: string) => ['manager', 'admin'].includes(String(roleOf(token)))
