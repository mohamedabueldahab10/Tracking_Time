import { Pencil } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Entry } from '../../api/types'
import { Button } from '../../components/button'
import { Dialog } from '../../components/dialog'
import { formatDay, formatMinutes, formatTime, noon } from '../../lib/time'
import { useSession } from '../auth/session'
import { ApproveButton } from './approve-button'
import { ChangeList } from './change-list'
import { CorrectionForm } from './correction-form'
import { StatusPill } from './status-pill'

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex justify-between gap-6 py-2.5">
    <dt className="text-muted">{label}</dt>
    <dd className="text-right font-medium tabular-nums">{children}</dd>
  </div>
)

const range = (start: string, end: string | null) =>
  `${formatTime(start)} to ${end ? formatTime(end) : 'now'}`

type Props = { entry: Entry; onChange: (entry: Entry) => void; onClose: () => void }

export function EntryPanel({ entry, onChange, onClose }: Props) {
  const { session } = useSession()
  const [correcting, setCorrecting] = useState(false)
  const isOwn = entry.user_id === session?.user.id

  return (
    <Dialog
      shape="side"
      title={entry.employee_name}
      text={formatDay(noon(entry.day))}
      onClose={onClose}
    >
      {correcting ? (
        <CorrectionForm
          entry={entry}
          onClose={() => setCorrecting(false)}
          onSaved={(saved) => {
            onChange(saved)
            setCorrecting(false)
          }}
        />
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-3xl font-semibold tracking-tight tabular-nums">
              {formatMinutes(entry.worked_minutes)}
            </p>
            <StatusPill entry={entry} />
          </div>
          <dl className="divide-y divide-line text-sm">
            <Line label="In and out">{range(entry.clock_in, entry.clock_out)}</Line>
            <Line label="Planned shift">
              {entry.shift ? (
                <>
                  {range(entry.shift.planned_start, entry.shift.planned_end)}
                  <span className="block font-normal text-muted">{entry.shift.location}</span>
                </>
              ) : (
                'None'
              )}
            </Line>
            {entry.late_minutes > 0 && (
              <Line label="Late">
                <span className="text-alert">{formatMinutes(entry.late_minutes)}</span>
              </Line>
            )}
            <Line label="Breaks">
              {entry.breaks.length === 0
                ? 'None'
                : entry.breaks.map((item) => (
                    <span key={item.id} className="block">
                      {range(item.start_at, item.end_at)}
                    </span>
                  ))}
            </Line>
            {entry.break_deduction_minutes > 0 && (
              <Line label="Missing break, taken off">
                {formatMinutes(entry.break_deduction_minutes)}
              </Line>
            )}
            {entry.correction_note && <Line label="Note">{entry.correction_note}</Line>}
          </dl>

          {isOwn ? (
            <p className="mt-5 rounded-[10px] bg-sunken px-3 py-2.5 text-sm text-muted">
              This is your own time. Another manager has to check it.
            </p>
          ) : (
            <div className="mt-5 flex flex-wrap gap-2">
              <ApproveButton entry={entry} onDone={onChange} />
              <Button onClick={() => setCorrecting(true)}>
                <Pencil aria-hidden /> Correct times
              </Button>
            </div>
          )}
          <ChangeList entryId={entry.id} />
        </>
      )}
    </Dialog>
  )
}
