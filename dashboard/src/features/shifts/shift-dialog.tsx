import { useState } from 'react'
import { useCancelShift, useSaveShift } from '../../api/queries'
import type { Shift } from '../../api/types'
import { Button } from '../../components/button'
import { Dialog } from '../../components/dialog'
import { Field, FormError, Input } from '../../components/field'
import { EmployeeSelect } from '../employees/employee-select'
import { endsNextDay, toPlannedTimes, type ShiftDraft } from './shift-times'

type Props = {
  initial: ShiftDraft
  /** Set to change a shift. Left out to plan a new one. */
  shift?: Shift | undefined
  locations: string[]
  onClose: () => void
}

export function ShiftDialog({ initial, shift, locations, onClose }: Props) {
  const [draft, setDraft] = useState(initial)
  const [problem, setProblem] = useState<string | null>(null)
  const save = useSaveShift(shift?.id)
  const cancel = useCancelShift(shift?.id ?? '')
  const set = (values: Partial<ShiftDraft>) => setDraft({ ...draft, ...values })

  const submit = () => {
    const times = toPlannedTimes(draft)
    if (!times) return setProblem('A shift cannot be longer than 16 hours.')
    setProblem(null)
    save.mutate(
      { user_id: draft.userId, location: draft.location.trim(), ...times },
      { onSuccess: onClose },
    )
  }

  return (
    <Dialog
      title={shift ? 'Change shift' : 'Plan a shift'}
      text={
        shift?.cancelled_at
          ? 'This shift is cancelled. The employee does not see it.'
          : 'The employee sees it in the app.'
      }
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <Field label="Employee">
          <EmployeeSelect
            required
            value={draft.userId}
            onChange={(e) => set({ userId: e.target.value })}
          />
        </Field>
        <Field label="Day">
          <Input
            type="date"
            required
            value={draft.day}
            onChange={(e) => set({ day: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start">
            <Input
              type="time"
              required
              value={draft.start}
              onChange={(e) => set({ start: e.target.value })}
            />
          </Field>
          <Field label="End" hint={endsNextDay(draft) ? 'On the next day' : undefined}>
            <Input
              type="time"
              required
              value={draft.end}
              onChange={(e) => set({ end: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Location">
          <Input
            required
            maxLength={100}
            pattern=".*\S.*"
            title="Enter a location"
            list="locations"
            value={draft.location}
            onChange={(e) => set({ location: e.target.value })}
          />
          <datalist id="locations">
            {locations.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>
        {problem && <FormError>{problem}</FormError>}
        <div className="flex justify-end gap-2 pt-1">
          {shift && (
            <Button
              look={shift.cancelled_at ? 'secondary' : 'danger'}
              className="mr-auto"
              loading={cancel.isPending}
              onClick={() => cancel.mutate(!shift.cancelled_at, { onSuccess: onClose })}
            >
              {shift.cancelled_at ? 'Restore shift' : 'Cancel shift'}
            </Button>
          )}
          <Button type="submit" look="primary" loading={save.isPending}>
            {shift ? 'Save shift' : 'Plan shift'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
