import { SearchX } from 'lucide-react'
import { useState } from 'react'
import { PAGE_SIZE, useEntries } from '../../api/queries'
import type { Entry, EntryFilters } from '../../api/types'
import { Button } from '../../components/button'
import { Pill } from '../../components/pill'
import { ErrorMessage, Message, SkeletonRows } from '../../components/state'
import { Cell, Table } from '../../components/table'
import { formatDay, formatMinutes, formatTime } from '../../lib/time'
import { ApproveButton } from './approve-button'
import { EntryPanel } from './entry-panel'
import { StatusPill } from './status-pill'

type Props = { filters: EntryFilters; onPage: (page: number) => void }

/** The open entry stays open when a change moves it out of the filtered list. */
export function EntriesTable(props: Props) {
  const { data } = useEntries(props.filters)
  const [opened, setOpened] = useState<Entry | null>(null)
  const entry = data?.items.find(({ id }) => id === opened?.id) ?? opened

  return (
    <>
      <List {...props} onOpen={setOpened} />
      {entry && <EntryPanel entry={entry} onChange={setOpened} onClose={() => setOpened(null)} />}
    </>
  )
}

function List({ filters, onPage, onOpen }: Props & { onOpen: (entry: Entry) => void }) {
  const { data, error, refetch, isPlaceholderData } = useEntries(filters)

  if (error && !data) return <ErrorMessage error={error} onRetry={() => void refetch()} />
  if (!data) return <SkeletonRows rows={8} />

  const page = Math.max(1, Number(filters.page) || 1)
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE))
  if (data.items.length === 0) {
    return (
      <Message
        icon={SearchX}
        title="No entries here"
        text="Nobody worked with these filters. Try another person, status or period."
      >
        {page > 1 && <Button onClick={() => onPage(pages)}>Go to the last page</Button>}
      </Message>
    )
  }

  return (
    // A tablet has no room for the break column. The breaks are in the open entry.
    <div
      className={`max-xl:[&_td:nth-child(4)]:hidden max-xl:[&_th:nth-child(4)]:hidden ${
        isPlaceholderData ? 'opacity-60' : ''
      }`}
    >
      <Table head={['Employee', 'Day', 'In and out', 'Break', 'Worked', 'Status', '']}>
        {data.items.map((entry) => (
          <tr key={entry.id} className="hover:bg-canvas">
            <Cell className="font-medium whitespace-nowrap">{entry.employee_name}</Cell>
            <Cell className="whitespace-nowrap">{formatDay(entry.clock_in)}</Cell>
            <Cell className="whitespace-nowrap tabular-nums">
              {formatTime(entry.clock_in)} to {entry.clock_out ? formatTime(entry.clock_out) : 'now'}
              {entry.late_minutes > 0 && (
                <span className="mt-1 block">
                  <Pill tone="alert">{formatMinutes(entry.late_minutes)} late</Pill>
                </span>
              )}
            </Cell>
            <Cell className="whitespace-nowrap tabular-nums">
              {formatMinutes(entry.break_minutes + entry.break_deduction_minutes)}
            </Cell>
            <Cell className="font-semibold whitespace-nowrap tabular-nums">
              {formatMinutes(entry.worked_minutes)}
            </Cell>
            <Cell>
              <StatusPill entry={entry} />
            </Cell>
            <Cell>
              <div className="flex justify-end gap-2">
                <ApproveButton compact entry={entry} />
                <Button
                  aria-label={`Open the entry of ${entry.employee_name}, ${formatDay(entry.clock_in)}`}
                  onClick={() => onOpen(entry)}
                >
                  Open
                </Button>
              </div>
            </Cell>
          </tr>
        ))}
      </Table>
      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted">
        <span>
          {data.total} {data.total === 1 ? 'entry' : 'entries'}, page {page} of {pages}
        </span>
        <div className="flex gap-2">
          <Button disabled={page <= 1} onClick={() => onPage(page - 1)}>
            Previous
          </Button>
          <Button disabled={page >= pages} onClick={() => onPage(page + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
