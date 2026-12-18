import type { ReportRow } from '../../api/types'
import { Card, CardHeader } from '../../components/page'
import { formatMinutes } from '../../lib/time'
import { totalsByPerson } from './report-data'

const Key = ({ color, label }: { color: string; label: string }) => (
  <span className="flex items-center gap-1.5">
    <span className={`size-2.5 rounded-[3px] ${color}`} aria-hidden />
    {label}
  </span>
)

/** Regular hours and overtime per person, all on the same scale. */
export function HoursChart({ rows }: { rows: ReportRow[] }) {
  const people = totalsByPerson(rows)
  const longest = Math.max(1, ...people.map(({ regular, overtime }) => regular + overtime))
  const share = (minutes: number) => `${(minutes / longest) * 100}%`

  return (
    <Card className="mb-6">
      <CardHeader title="Hours per person">
        <div className="flex gap-4 text-sm text-muted">
          <Key color="bg-work" label="Regular" />
          <Key color="bg-over" label="Overtime" />
        </div>
      </CardHeader>
      <ul className="space-y-3 px-5 pt-2 pb-5 text-sm">
        {people.map(({ id, name, regular, overtime }) => (
          <li key={id} className="grid grid-cols-[8rem_1fr_11rem] items-center gap-4">
            <span className="truncate font-medium">{name}</span>
            <div className="flex h-4 gap-0.5" aria-hidden>
              {regular > 0 && (
                <div
                  title={`Regular: ${formatMinutes(regular)}`}
                  className="rounded-[4px] bg-work"
                  style={{ width: share(regular) }}
                />
              )}
              {overtime > 0 && (
                <div
                  title={`Overtime: ${formatMinutes(overtime)}`}
                  className="rounded-[4px] bg-over"
                  style={{ width: share(overtime) }}
                />
              )}
            </div>
            <span className="tabular-nums">
              <span className="font-semibold">{formatMinutes(regular + overtime)}</span>
              {overtime > 0 && (
                <span className="block text-muted">{formatMinutes(overtime)} overtime</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
