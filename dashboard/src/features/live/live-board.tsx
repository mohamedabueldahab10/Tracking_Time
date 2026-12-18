import { Coffee, UserRoundCheck } from 'lucide-react'
import { useOutletContext } from 'react-router'
import { useBoard } from '../../api/queries'
import type { BoardRow } from '../../api/types'
import { Avatar } from '../../components/avatar'
import { Card, CardHeader } from '../../components/page'
import { Pill } from '../../components/pill'
import { ErrorMessage, Message, SkeletonRows } from '../../components/state'
import { formatClock, formatMinutes, formatTime } from '../../lib/time'
import { useNow } from '../../lib/use-now'
import { shiftBar } from './shift-bar'

const COLORS = { late: 'bg-alert/35', work: 'bg-work', break: 'bg-pause' }

export function LiveBoard() {
  const connected = useOutletContext<boolean>()
  const { data, error, refetch } = useBoard()
  const now = useNow()

  return (
    <Card>
      <CardHeader title="Who is clocked in">
        {connected ? <Pill tone="work">Live</Pill> : <Pill tone="neutral">Updates every minute</Pill>}
      </CardHeader>
      {error && !data ? (
        <ErrorMessage error={error} onRetry={() => void refetch()} />
      ) : !data ? (
        <SkeletonRows rows={4} />
      ) : data.length === 0 ? (
        <Message
          icon={UserRoundCheck}
          title="Nobody is clocked in"
          text="People appear here as soon as they clock in on their phone."
        />
      ) : (
        <ul className="divide-y divide-line px-5">
          {data.map((row) => (
            <BoardItem key={row.id} row={row} now={now} />
          ))}
        </ul>
      )}
    </Card>
  )
}

function BoardItem({ row, now }: { row: BoardRow; now: number }) {
  return (
    <li className="flex gap-4 py-4">
      <Avatar name={row.employee_name} url={row.avatar_url} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-medium">{row.employee_name}</p>
          {row.on_break_since && (
            <Pill tone="pause">
              <Coffee aria-hidden /> On a break since {formatTime(row.on_break_since)}
            </Pill>
          )}
          {row.late_minutes > 0 && (
            <Pill tone="alert">{formatMinutes(row.late_minutes)} late</Pill>
          )}
          <p className="ml-auto font-semibold tabular-nums" title="Time since clock-in">
            {formatClock(now - Date.parse(row.clock_in))}
          </p>
        </div>
        <p className="mt-0.5 text-sm text-muted">
          In at {formatTime(row.clock_in)}
          {row.shift ? `, ${row.shift.location}` : ', no planned shift'}
        </p>
        {row.shift && (
          <div className="mt-2.5 flex items-center gap-2.5 text-xs text-muted tabular-nums">
            {formatTime(row.shift.planned_start)}
            <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-sunken" aria-hidden>
              {shiftBar(row, now).map(({ kind, left, width }) => (
                <div
                  key={kind}
                  className={`absolute inset-y-0 ${COLORS[kind]}`}
                  style={{ left: `${left}%`, width: `${width}%` }}
                />
              ))}
            </div>
            {formatTime(row.shift.planned_end)}
          </div>
        )}
      </div>
    </li>
  )
}
