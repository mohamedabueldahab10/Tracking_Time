import { CalendarX, Download } from 'lucide-react'
import { useExportReport, useReport } from '../api/queries'
import type { ReportFilters } from '../api/types'
import { Button } from '../components/button'
import { Field, Input } from '../components/field'
import { Card, PageHeader } from '../components/page'
import { Segmented } from '../components/segmented'
import { ErrorMessage, Message, Skeleton, SkeletonRows } from '../components/state'
import { EmployeeSelect } from '../features/employees/employee-select'
import { HoursChart } from '../features/reports/hours-chart'
import { PERIODS, periodDates } from '../features/reports/report-data'
import { ReportTable } from '../features/reports/report-table'
import { cairoDay, formatMinutes, type Group } from '../lib/time'
import { useFilters } from '../lib/use-filters'

const GROUPS: { value: Group; label: string }[] = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
]

const Total = ({ label, value }: { label: string; value: string | number | undefined }) => (
  <Card className="p-5">
    <p className="text-sm font-medium text-muted">{label}</p>
    {value === undefined ? (
      <Skeleton className="mt-2 h-8 w-28" />
    ) : (
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
    )}
  </Card>
)

export function ReportsPage() {
  const today = cairoDay()
  const { filters, change } = useFilters<ReportFilters>({
    ...periodDates('week', today),
    group: 'week',
    employee: '',
  })
  const { data, error, refetch, isPlaceholderData } = useReport(filters)
  const exportReport = useExportReport()

  const period = PERIODS.find(({ value }) => {
    const { from, to } = periodDates(value, today)
    return from === filters.from && to === filters.to
  })

  return (
    <>
      <PageHeader title="Reports" text="Hours, overtime and late arrivals of finished entries.">
        <Button
          look="primary"
          disabled={!data?.rows.length}
          loading={exportReport.isPending}
          onClick={() => exportReport.mutate(filters)}
        >
          {!exportReport.isPending && <Download aria-hidden />} Export CSV
        </Button>
      </PageHeader>

      <Card className="mb-6 space-y-4 p-5">
        <div className="flex flex-wrap gap-3">
          <Segmented
            label="Period"
            options={PERIODS}
            value={period?.value ?? null}
            onChange={(value) => change(periodDates(value, today))}
          />
          <Segmented
            label="Group by"
            options={GROUPS}
            value={filters.group}
            onChange={(group) => change({ group })}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="From">
            <Input
              type="date"
              max={filters.to}
              value={filters.from}
              onChange={(e) => e.target.value && change({ from: e.target.value })}
            />
          </Field>
          <Field label="To">
            <Input
              type="date"
              min={filters.from}
              value={filters.to}
              onChange={(e) => e.target.value && change({ to: e.target.value })}
            />
          </Field>
          <Field label="Employee">
            <EmployeeSelect
              all="Everyone"
              value={filters.employee}
              onChange={(e) => change({ employee: e.target.value })}
            />
          </Field>
        </div>
      </Card>

      {error && !data ? (
        <Card>
          <ErrorMessage error={error} onRetry={() => void refetch()} />
        </Card>
      ) : (
        <div className={isPlaceholderData ? 'opacity-60' : ''}>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <Total label="Worked" value={data && formatMinutes(data.totals.worked_minutes)} />
            <Total label="Overtime" value={data && formatMinutes(data.totals.overtime_minutes)} />
            <Total label="Late arrivals" value={data?.totals.late_arrivals} />
          </div>
          {!data ? (
            <Card>
              <SkeletonRows />
            </Card>
          ) : data.rows.length === 0 ? (
            <Card>
              <Message
                icon={CalendarX}
                title="No hours in this period"
                text="Choose another period or person. Running entries count after the clock-out."
              />
            </Card>
          ) : (
            <>
              <HoursChart rows={data.rows} />
              <ReportTable key={JSON.stringify(filters)} rows={data.rows} group={filters.group} />
            </>
          )}
        </div>
      )}
    </>
  )
}
