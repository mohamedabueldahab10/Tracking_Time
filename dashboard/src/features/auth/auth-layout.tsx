import type { ReactNode } from 'react'

type Props = { title: string; text: string; children?: ReactNode }

export const AuthLayout = ({ title, text, children }: Props) => (
  <main className="grid min-h-dvh lg:grid-cols-2">
    <div className="hidden place-items-center bg-[#3a1d4d] p-12 lg:grid">
      <div className="text-center text-white">
        <img src="/favicon.svg" alt="" className="mx-auto size-56" />
        <p className="text-3xl font-semibold tracking-tight">Time Tracker</p>
        <p className="mt-2 text-white/75">Hours, breaks and shifts of your team.</p>
      </div>
    </div>
    <div className="grid place-items-center p-6">
      <div className="w-full max-w-sm">
        <img src="/favicon.svg" alt="" className="mb-6 size-14 lg:hidden" />
        <h1 className="text-[1.75rem] font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 mb-6 text-sm text-muted">{text}</p>
        {children}
      </div>
    </div>
  </main>
)
