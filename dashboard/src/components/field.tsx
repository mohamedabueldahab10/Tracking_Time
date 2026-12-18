import type { ComponentProps, ReactNode } from 'react'

const control =
  'h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted focus:border-link disabled:opacity-60'

type FieldProps = { label: string; hint?: ReactNode; className?: string; children: ReactNode }

export function Field({ label, hint, className = '', children }: FieldProps) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
    </label>
  )
}

export const Input = ({ className = '', ...props }: ComponentProps<'input'>) => (
  <input className={`${control} ${className}`} {...props} />
)

export const Select = ({ className = '', ...props }: ComponentProps<'select'>) => (
  <select className={`${control} ${className}`} {...props} />
)

export const TextArea = ({ className = '', ...props }: ComponentProps<'textarea'>) => (
  <textarea className={`${control} h-auto py-2 ${className}`} {...props} />
)

export const FormError = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="rounded-[10px] bg-alert-soft px-3 py-2.5 text-sm font-medium text-alert">
    {children}
  </p>
)
