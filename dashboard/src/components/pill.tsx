import type { ReactNode } from 'react'

const tones = {
  live: 'bg-work text-surface',
  work: 'bg-work-soft text-work',
  pause: 'bg-pause-soft text-pause',
  over: 'bg-over-soft text-over',
  alert: 'bg-alert-soft text-alert',
  neutral: 'bg-sunken text-muted',
}

export const Pill = ({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap [&>svg]:size-3 ${tones[tone]}`}
  >
    {children}
  </span>
)
