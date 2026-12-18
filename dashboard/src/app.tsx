import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import { Toaster } from 'sonner'
import { SessionProvider } from './features/auth/session-provider'
import { queryClient } from './lib/query'
import { useIsDark } from './lib/theme'
import { router } from './router'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
      <Toaster richColors position="bottom-center" theme={useIsDark() ? 'dark' : 'light'} />
    </QueryClientProvider>
  )
}
