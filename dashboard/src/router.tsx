import { createBrowserRouter } from 'react-router'
import { RequireManager } from './layouts/manager-layout'
import { DashboardPage } from './pages/dashboard-page'
import { LoginPage } from './pages/login-page'
import { NotFoundPage } from './pages/not-found-page'
import { ResetPasswordPage } from './pages/reset-password-page'

// The lazy pages are downloaded when they are first opened.
export const router = createBrowserRouter([
  { path: '/login', Component: LoginPage },
  { path: '/reset-password', Component: ResetPasswordPage },
  {
    Component: RequireManager,
    HydrateFallback: () => null,
    children: [
      { path: '/', Component: DashboardPage },
      {
        path: '/entries',
        lazy: async () => ({ Component: (await import('./pages/entries-page')).EntriesPage }),
      },
      {
        path: '/shifts',
        lazy: async () => ({ Component: (await import('./pages/shifts-page')).ShiftsPage }),
      },
      {
        path: '/reports',
        lazy: async () => ({ Component: (await import('./pages/reports-page')).ReportsPage }),
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
