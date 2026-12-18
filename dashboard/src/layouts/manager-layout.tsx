import { CalendarDays, ChartColumn, Clock, LayoutDashboard, LogOut, Moon, Sun } from 'lucide-react'
import { Navigate, NavLink, Outlet } from 'react-router'
import { isManager } from '../features/auth/role'
import { useSession } from '../features/auth/session'
import { useLiveUpdates } from '../features/live/use-live-updates'
import { supabase } from '../lib/supabase'
import { toggleTheme, useIsDark } from '../lib/theme'

const PAGES = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/entries', label: 'Time entries', icon: Clock },
  { to: '/shifts', label: 'Shifts', icon: CalendarDays },
  { to: '/reports', label: 'Reports', icon: ChartColumn },
]

const item =
  'flex h-11 items-center gap-3 rounded-full px-4 text-sm font-medium text-muted hover:bg-sunken hover:text-ink max-lg:w-11 max-lg:justify-center max-lg:px-0 [&>svg]:size-5 [&>svg]:shrink-0'

/** Keeps everything below it for signed-in managers. */
export function RequireManager() {
  const { loading, session } = useSession()
  if (loading) return null
  if (!session || !isManager(session.access_token)) return <Navigate to="/login" replace />
  return <ManagerLayout email={session.user.email} />
}

function ManagerLayout({ email }: { email: string | undefined }) {
  const connected = useLiveUpdates()
  const isDark = useIsDark()
  const ThemeIcon = isDark ? Sun : Moon
  const themeLabel = isDark ? 'Light theme' : 'Dark theme'

  return (
    <div className="flex min-h-dvh">
      {/* On a tablet the sidebar shrinks to icons. */}
      <aside className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col bg-surface p-4 max-lg:w-[4.75rem]">
        <div className="mb-8 flex items-center gap-3 px-1 pt-1 max-lg:justify-center max-lg:px-0">
          <img src="/favicon.svg" alt="" className="size-10" />
          <span className="font-semibold max-lg:hidden">Time Tracker</span>
        </div>
        <nav className="flex flex-col gap-1">
          {PAGES.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              title={label}
              className={({ isActive }) =>
                `${item} ${isActive ? 'bg-brand! font-semibold text-on-brand!' : ''}`
              }
            >
              <Icon aria-hidden />
              <span className="max-lg:sr-only">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          <p className="truncate px-4 pb-2 text-xs text-muted max-lg:hidden">{email}</p>
          <button type="button" title={themeLabel} onClick={toggleTheme} className={item}>
            <ThemeIcon aria-hidden />
            <span className="max-lg:sr-only">{themeLabel}</span>
          </button>
          <button
            type="button"
            title="Sign out"
            onClick={() => void supabase.auth.signOut({ scope: 'local' })}
            className={item}
          >
            <LogOut aria-hidden />
            <span className="max-lg:sr-only">Sign out</span>
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-5 lg:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet context={connected} />
        </div>
      </main>
    </div>
  )
}
