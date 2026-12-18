const looks = {
  /** For the one main action of a view. */
  primary: 'bg-brand text-on-brand hover:opacity-90',
  secondary: 'bg-sunken text-ink hover:bg-line',
  approve: 'bg-work-soft text-work hover:opacity-80',
  danger: 'bg-alert-soft text-alert hover:opacity-80',
  quiet: 'text-muted hover:bg-sunken hover:text-ink',
}

export type Look = keyof typeof looks

/** Also for links that should look like a button. */
export const buttonClass = (look: Look = 'secondary') =>
  `inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition disabled:pointer-events-none disabled:opacity-50 [&>svg]:size-4 ${looks[look]}`
