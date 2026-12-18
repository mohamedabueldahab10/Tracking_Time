import { CircleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { messageOf } from '../api/client'
import { Button } from './button'

type MessageProps = { icon: LucideIcon; title: string; text: string; children?: ReactNode }

/** Fills the place of a list that is empty or failed to load. */
export const Message = ({ icon: Icon, title, text, children }: MessageProps) => (
  <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
    <div className="mb-1 grid size-12 place-items-center rounded-full bg-sunken text-muted">
      <Icon className="size-5" aria-hidden />
    </div>
    <p className="font-semibold">{title}</p>
    <p className="max-w-sm text-sm text-muted">{text}</p>
    {children && <div className="mt-2">{children}</div>}
  </div>
)

export const ErrorMessage = ({ error, onRetry }: { error: unknown; onRetry: () => void }) => (
  <Message icon={CircleAlert} title="This did not load" text={messageOf(error)}>
    <Button onClick={onRetry}>Try again</Button>
  </Message>
)

export const Skeleton = ({ className }: { className: string }) => (
  <div className={`animate-pulse rounded-[10px] bg-sunken motion-reduce:animate-none ${className}`} />
)

export const SkeletonRows = ({ rows = 6 }: { rows?: number }) => (
  <div className="space-y-3 p-4" role="status" aria-label="Loading">
    {Array.from({ length: rows }, (_, index) => (
      <Skeleton key={index} className="h-11" />
    ))}
  </div>
)
