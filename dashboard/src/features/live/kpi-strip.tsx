import type { ReactNode } from 'react'
import { useSummary } from '../../api/queries'
import { Card } from '../../components/page'
import { ErrorMessage, Skeleton } from '../../components/state'
import { formatMinutes } from '../../lib/time'

type KpiProps = { label: string; value: ReactNode; detail: string; tone?: string }

const Kpi = ({ label, value, detail, tone = '' }: KpiProps) => (
  <Card className="p-5">
    <p className="text-sm font-medium text-muted">{label}</p>
    <p className={`mt-2 text-3xl font-semibold tracking-tight tabular-nums ${tone}`}>{value}</p>
    <p className="mt-1 text-sm text-muted">{detail}</p>
  </Card>
)

export function KpiStrip() {
  const { data, error, refetch } = useSummary()

  if (error && !data) {
    return (
      <Card>
        <ErrorMessage error={error} onRetry={() => void refetch()} />
      </Card>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {data ? (
        <>
          <Kpi
            label="Clocked in now"
            value={data.clocked_in_now}
            detail={data.on_break_now > 0 ? `${data.on_break_now} on a break` : 'Nobody on a break'}
            tone={data.clocked_in_now > 0 ? 'text-work' : ''}
          />
          <Kpi
            label="Hours this week"
            value={formatMinutes(data.week_minutes)}
            detail="Everyone, since Sunday"
          />
          <Kpi
            label="Overtime this week"
            value={formatMinutes(data.week_overtime_minutes)}
            detail="Above the weekly targets"
            tone={data.week_overtime_minutes > 0 ? 'text-over' : ''}
          />
          <Kpi
            label="Late today"
            value={data.late_today}
            detail="After the first 5 minutes"
            tone={data.late_today > 0 ? 'text-alert' : ''}
          />
        </>
      ) : (
        Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-[7.75rem]" />)
      )}
    </div>
  )
}
