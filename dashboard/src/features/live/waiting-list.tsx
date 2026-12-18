import { CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { useEntries } from '../../api/queries'
import { Card, CardHeader } from '../../components/page'
import { ErrorMessage, Message, SkeletonRows } from '../../components/state'
import { formatDay, formatMinutes, formatTime } from '../../lib/time'
import { ApproveButton } from '../entries/approve-button'

const SHOWN = 6

export function WaitingList() {
  const { data, error, refetch } = useEntries({ status: 'pending' }, SHOWN)

  return (
    <Card>
      <CardHeader title="Waiting for approval">
        <Link
          to="/entries?status=pending"
          className="text-sm font-medium text-link hover:underline"
        >
          {data && data.total > SHOWN ? `See all ${data.total}` : 'See all'}
        </Link>
      </CardHeader>
      {error && !data ? (
        <ErrorMessage error={error} onRetry={() => void refetch()} />
      ) : !data ? (
        <SkeletonRows />
      ) : data.items.length === 0 ? (
        <Message icon={CircleCheck} title="All caught up" text="Every finished entry is checked." />
      ) : (
        <ul className="divide-y divide-line px-5 pb-1">
          {data.items.map((entry) => (
            <li key={entry.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {entry.employee_name}
                  <span className="text-muted">, {formatMinutes(entry.worked_minutes)}</span>
                </p>
                <p className="truncate text-sm text-muted">
                  {formatDay(entry.clock_in)}, {formatTime(entry.clock_in)} to{' '}
                  {entry.clock_out && formatTime(entry.clock_out)}
                </p>
              </div>
              <ApproveButton entry={entry} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
