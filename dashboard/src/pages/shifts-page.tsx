import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { useEmployees, useShifts } from '../api/queries'
import type { Shift } from '../api/types'
import { Button } from '../components/button'
import { Card, PageHeader } from '../components/page'
import { ErrorMessage, SkeletonRows } from '../components/state'
import { ShiftDialog } from '../features/shifts/shift-dialog'
import { toShiftDraft, type ShiftDraft } from '../features/shifts/shift-times'
import { WeekGrid } from '../features/shifts/week-grid'
import { addDays, cairoDay, formatWeek, weekStart } from '../lib/time'
import { useFilters } from '../lib/use-filters'

type Editing = { initial: ShiftDraft; shift?: Shift }

export function ShiftsPage() {
  const thisWeek = weekStart(cairoDay())
  const { filters, change } = useFilters({ week: thisWeek })
  const { week } = filters
  const employees = useEmployees()
  const shifts = useShifts(week)
  const [editing, setEditing] = useState<Editing | null>(null)

  const locations = [...new Set(shifts.data?.map((shift) => shift.location))]
  const error = employees.error ?? shifts.error
  const move = (days: number) => change({ week: addDays(week, days) })

  /** Suggests the usual times and place of the person. */
  const add = (userId: string, day: string) => {
    const usual = shifts.data?.findLast((shift) => shift.user_id === userId)
    setEditing({
      initial: usual
        ? { ...toShiftDraft(usual), day }
        : { userId, day, start: '09:00', end: '17:30', location: '' },
    })
  }

  return (
    <>
      <PageHeader title="Shifts" text="Plan who works when. Choose a shift to change it.">
        <div className="flex items-center gap-1">
          <Button look="quiet" aria-label="Previous week" className="px-3" onClick={() => move(-7)}>
            <ChevronLeft aria-hidden />
          </Button>
          <p className="min-w-40 text-center text-sm font-semibold tabular-nums">
            {formatWeek(week)}
          </p>
          <Button look="quiet" aria-label="Next week" className="px-3" onClick={() => move(7)}>
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <Button disabled={week === thisWeek} onClick={() => change({ week: thisWeek })}>
          This week
        </Button>
        <Button look="primary" onClick={() => add('', week > cairoDay() ? week : cairoDay())}>
          <Plus aria-hidden /> Plan a shift
        </Button>
      </PageHeader>

      <Card>
        {error && !(employees.data && shifts.data) ? (
          <ErrorMessage
            error={error}
            onRetry={() => {
              void employees.refetch()
              void shifts.refetch()
            }}
          />
        ) : employees.data && shifts.data ? (
          <WeekGrid
            week={week}
            employees={employees.data}
            shifts={shifts.data}
            onAdd={add}
            onOpen={(shift) => setEditing({ initial: toShiftDraft(shift), shift })}
          />
        ) : (
          <SkeletonRows rows={7} />
        )}
      </Card>

      {editing && (
        <ShiftDialog {...editing} locations={locations} onClose={() => setEditing(null)} />
      )}
    </>
  )
}
