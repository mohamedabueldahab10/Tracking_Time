import { useChanges } from '../../api/queries'
import type { Change } from '../../api/types'
import { Skeleton } from '../../components/state'
import { formatDay, formatTime } from '../../lib/time'

const times = ({ clock_in, clock_out }: Change['before']) =>
  `${formatTime(clock_in)} to ${clock_out ? formatTime(clock_out) : 'running'}`

/** Who corrected or approved an entry, with the times before and after. */
export function ChangeList({ entryId }: { entryId: string }) {
  const { data, isError } = useChanges(entryId)

  return (
    <section className="mt-8">
      <h3 className="mb-2 font-semibold">History</h3>
      {isError ? (
        <p className="text-sm text-muted">The history did not load.</p>
      ) : !data ? (
        <Skeleton className="h-12" />
      ) : data.length === 0 ? (
        <p className="text-sm text-muted">Nobody changed this entry.</p>
      ) : (
        <ul className="space-y-4 text-sm">
          {data.map((change) => (
            <li key={change.id} className="border-l-2 border-line pl-3">
              <p className="font-medium">
                {change.actor.name} {change.action} it
              </p>
              <p className="text-muted">
                {formatDay(change.created_at)}, {formatTime(change.created_at)}
              </p>
              {change.action === 'corrected' && (
                <p className="mt-1 tabular-nums">
                  <s className="text-muted">{times(change.before)}</s> {times(change.after)}
                </p>
              )}
              {change.note && <p className="mt-1">“{change.note}”</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
