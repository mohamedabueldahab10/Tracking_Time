import { useState } from 'react'
import { useSaveTarget } from '../../api/queries'
import type { Employee } from '../../api/types'
import { Button } from '../../components/button'
import { Dialog } from '../../components/dialog'
import { Field, Input } from '../../components/field'

export function TargetDialog({ employee, onClose }: { employee: Employee; onClose: () => void }) {
  const [hours, setHours] = useState(String(employee.weekly_target_hours))
  const save = useSaveTarget(employee.id)

  return (
    <Dialog
      title={employee.name}
      text="Time above the weekly target counts as overtime."
      onClose={onClose}
    >
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate(Number(hours), { onSuccess: onClose })
        }}
      >
        <Field label="Weekly target in hours" hint="Reports of earlier weeks use the new target too.">
          <Input
            type="number"
            required
            min={0}
            max={80}
            step={0.5}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Close</Button>
          <Button type="submit" look="primary" loading={save.isPending}>
            Save target
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
