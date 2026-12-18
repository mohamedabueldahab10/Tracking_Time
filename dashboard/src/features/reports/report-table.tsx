import { useState } from 'react'
import type { ReportRow } from '../../api/types'
import { Button } from '../../components/button'
import { Card } from '../../components/page'
import { Pill } from '../../components/pill'
import { Cell, Table } from '../../components/table'
import { formatMinutes, formatPeriod, type Group } from '../../lib/time'

const FIRST_ROWS = 30
const TITLES = { day: 'Day', week: 'Week', month: 'Month' }

export function ReportTable({ rows, group }: { rows: ReportRow[]; group: Group }) {
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? rows : rows.slice(0, FIRST_ROWS)

  return (
    <Card>
      <Table head={[TITLES[group], 'Employee', 'Days', 'Worked', 'Overtime', 'Late arrivals']}>
        {shown.map((row) => (
          <tr key={`${row.period_start}${row.user_id}`} className="hover:bg-canvas">
            <Cell className="whitespace-nowrap">{formatPeriod(row.period_start, group)}</Cell>
            <Cell className="font-medium whitespace-nowrap">{row.name}</Cell>
            <Cell className="tabular-nums">{row.days_worked}</Cell>
            <Cell className="font-semibold whitespace-nowrap tabular-nums">
              {formatMinutes(row.worked_minutes)}
            </Cell>
            <Cell className="whitespace-nowrap tabular-nums">
              {row.overtime_minutes > 0 ? (
                <Pill tone="over">{formatMinutes(row.overtime_minutes)}</Pill>
              ) : (
                <span className="text-muted">None</span>
              )}
            </Cell>
            <Cell className="whitespace-nowrap tabular-nums">
              {row.late_arrivals > 0 ? (
                <Pill tone="alert">
                  {row.late_arrivals}, {formatMinutes(row.late_minutes)}
                </Pill>
              ) : (
                <span className="text-muted">None</span>
              )}
            </Cell>
          </tr>
        ))}
      </Table>
      {shown.length < rows.length && (
        <div className="border-t border-line p-3 text-center">
          <Button onClick={() => setShowAll(true)}>Show all {rows.length} lines</Button>
        </div>
      )}
    </Card>
  )
}
