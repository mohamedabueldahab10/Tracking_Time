import { LoaderCircle } from 'lucide-react'
import type { ComponentProps } from 'react'
import { buttonClass, type Look } from './button-class'

type Props = ComponentProps<'button'> & { look?: Look; loading?: boolean }

export function Button({ look, loading, disabled, className = '', children, ...props }: Props) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading}
      className={`${buttonClass(look)} ${className}`}
      {...props}
    >
      {loading && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </button>
  )
}
