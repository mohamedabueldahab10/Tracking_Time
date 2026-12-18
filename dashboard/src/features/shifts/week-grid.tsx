import { Plus } from 'lucide-react'
import { useState } from 'react'
import type { Employee, Shift } from '../../api/types'
import { Avatar } from '../../components/avatar'
import { addDays, cairoDay, dateOf, formatMinutes, formatTime, weekdayOf } from '../../lib/time'
import { TargetDialog } from '../employees/target-dialog'
import { plannedMinutes } from './shift-times'

type Props = {
  week: string
  employees: Employee[]
  shifts: Shift[]
  onAdd: (userId: string, day: string) => void
  onOpen: (shift: Shift) => void
}

/** One row per person and one column per day. */
export function WeekGrid({ week, employees, shifts, onAdd, onOpen }: Props) {
  const [target, setTarget] = useState<Employee | null>(null)
  const today = cairoDay()
  const days = Array.from({ length: 7 }, (_, index) => addDays(week, index))

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[43rem] table-fixed text-sm">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="sticky left-0 z-10 w-48 bg-surface px-5 max-lg:w-32 max-lg:px-3 py-3 text-left font-medium text-muted">
              Employee
            </th>
            {days.map((day) => (
              <th
                key={day}
                scope="col"
                aria-current={day === today ? 'date' : undefined}
                className={`px-1.5 py-3 text-left font-medium ${day === today ? 'text-link' : 'text-muted'}`}
              >
                <span className="block font-semibold">{weekdayOf(day)}</span>
                {dateOf(day)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {employees.map((person) => {
            const own = shifts.filter((shift) => shift.user_id === person.id)
            return (
              <tr key={person.id}>
                <th scope="row" className="sticky left-0 z-10 bg-surface px-5 py-3 text-left align-top max-lg:px-3">
                  <button
                    type="button"
                    aria-label={`Weekly target of ${person.name}`}
                    onClick={() => setTarget(person)}
                    className="flex w-full items-center gap-3 text-left hover:text-link"
                  >
                    <span className="max-lg:hidden">
                      <Avatar name={person.name} url={person.avatar_url} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{person.name}</span>
                      <span className="block text-xs font-normal text-muted tabular-nums">
                        {formatMinutes(plannedMinutes(own))}
                        <br />
                        Target {person.weekly_target_hours} h
                      </span>
                    </span>
                  </button>
                </th>
                {days.map((day) => (
                  <td key={day} className={`p-1.5 align-top ${day === today ? 'bg-canvas' : ''}`}>
                    <div className="flex flex-col gap-1.5">
                      {own
                        .filter((shift) => cairoDay(shift.planned_start) === day)
                        .map((shift) => (
                          <ShiftCard key={shift.id} shift={shift} onOpen={() => onOpen(shift)} />
                        ))}
                      <button
                        type="button"
                        aria-label={`Plan ${person.name}, ${weekdayOf(day)} ${dateOf(day)}`}
                        onClick={() => onAdd(person.id, day)}
                        className="grid h-7 place-items-center rounded-[10px] text-muted opacity-50 hover:bg-sunken hover:opacity-100 focus-visible:opacity-100"
                      >
                        <Plus className="size-4" aria-hidden />
                      </button>
                    </div>
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      {target && <TargetDialog employee={target} onClose={() => setTarget(null)} />}
    </div>
  )
}

const ShiftCard = ({ shift, onOpen }: { shift: Shift; onOpen: () => void }) => (
  <button
    type="button"
    onClick={onOpen}
    className={`rounded-[10px] px-2 py-1.5 text-left text-xs leading-snug hover:opacity-80 ${
      shift.cancelled_at ? 'bg-sunken text-muted' : 'bg-work-soft text-work'
    }`}
  >
    <span className={`block font-semibold tabular-nums ${shift.cancelled_at ? 'line-through' : ''}`}>
      {formatTime(shift.planned_start)} to {formatTime(shift.planned_end)}
    </span>
    <span className="block truncate" title={shift.location}>
      {shift.cancelled_at ? 'Cancelled' : shift.location}
    </span>
  </button>
)
