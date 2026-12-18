import * as RadixDialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from './button'

const shapes = {
  center:
    'top-1/2 left-1/2 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[20px]',
  side: 'inset-y-0 right-0 w-full max-w-lg',
}

type DialogProps = {
  title: string
  text?: string
  shape?: keyof typeof shapes
  onClose: () => void
  children: ReactNode
}

export const Dialog = ({ title, text, shape = 'center', onClose, children }: DialogProps) => (
  <RadixDialog.Root open onOpenChange={(open) => !open && onClose()}>
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
      <RadixDialog.Content
        {...(text ? {} : { 'aria-describedby': undefined })}
        className={`fixed z-50 overflow-y-auto bg-surface p-6 text-ink shadow-xl ${shapes[shape]}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <RadixDialog.Title className="text-lg font-bold">{title}</RadixDialog.Title>
            {text && (
              <RadixDialog.Description className="mt-1 text-sm text-muted">
                {text}
              </RadixDialog.Description>
            )}
          </div>
          <RadixDialog.Close
            aria-label="Close"
            className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"
          >
            <X className="size-4" />
          </RadixDialog.Close>
        </div>
        {children}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  </RadixDialog.Root>
)

type ConfirmProps = {
  /** The button that opens the question. */
  label: ReactNode
  title: string
  text: string
  action: string
  loading: boolean
  onConfirm: () => Promise<unknown>
}

/** A button that asks before it does something that cannot be undone. */
export function ConfirmButton({ label, title, text, action, loading, onConfirm }: ConfirmProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <>
      <Button look="danger" onClick={() => setOpen(true)}>
        {label}
      </Button>
      {open && (
        <Dialog title={title} text={text} onClose={close}>
          <div className="flex justify-end gap-2">
            <Button onClick={close}>Cancel</Button>
            {/* A failed change shows its own toast, and the question stays open. */}
            <Button
              look="danger"
              loading={loading}
              onClick={() => void onConfirm().then(close, () => undefined)}
            >
              {action}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  )
}
