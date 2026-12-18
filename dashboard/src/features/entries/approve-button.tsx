import { Check } from 'lucide-react'
import { useApproveEntry } from '../../api/queries'
import type { Entry } from '../../api/types'
import { Button } from '../../components/button'
import { useSession } from '../auth/session'

type Props = {
  entry: Entry
  /** Shows only the icon on a tablet, for a narrow table. */
  compact?: boolean
  onDone?: (entry: Entry) => void
}

/** Only for a finished entry of somebody else. The database checks the same. */
export function ApproveButton({ entry, compact, onDone }: Props) {
  const { session } = useSession()
  const approve = useApproveEntry()
  if (!entry.clock_out || entry.status === 'approved' || entry.user_id === session?.user.id) {
    return null
  }
  return (
    <Button
      look="approve"
      aria-label={`Approve ${entry.employee_name}`}
      loading={approve.isPending}
      onClick={() => approve.mutate(entry.id, { onSuccess: onDone })}
    >
      {!approve.isPending && <Check aria-hidden />}
      <span className={compact ? 'max-xl:sr-only' : ''}>Approve</span>
    </Button>
  )
}
