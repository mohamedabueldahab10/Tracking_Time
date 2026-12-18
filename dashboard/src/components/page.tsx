import type { ComponentProps, ReactNode } from 'react'

type HeaderProps = { title: string; text: string; children?: ReactNode }

export const PageHeader = ({ title, text, children }: HeaderProps) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </header>
)

export const Card = ({ className = '', ...props }: ComponentProps<'section'>) => (
  <section className={`overflow-hidden rounded-[20px] bg-surface ${className}`} {...props} />
)

export const CardHeader = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="flex min-h-14 items-center justify-between gap-3 px-5 pt-3">
    <h2 className="font-semibold">{title}</h2>
    {children}
  </div>
)
