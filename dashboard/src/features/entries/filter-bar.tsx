import type { EntryFilters } from '../../api/types'
import { Button } from '../../components/button'
import { Field, Input, Select } from '../../components/field'
import { EmployeeSelect } from '../employees/employee-select'

type Props = {
  filters: EntryFilters
  onChange: (values: Partial<EntryFilters>) => void
  onReset: () => void
}

export const FilterBar = ({ filters, onChange, onReset }: Props) => (
  <div className="grid items-end gap-3 border-b border-line p-5 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_10rem_10rem_auto]">
    <Field label="Employee">
      <EmployeeSelect
        all="Everyone"
        value={filters.employee}
        onChange={(e) => onChange({ employee: e.target.value })}
      />
    </Field>
    <Field label="Status">
      <Select value={filters.status} onChange={(e) => onChange({ status: e.target.value })}>
        <option value="">All</option>
        <option value="open">Running</option>
        <option value="pending">Pending</option>
        <option value="corrected">Corrected</option>
        <option value="approved">Approved</option>
      </Select>
    </Field>
    <Field label="From">
      <Input
        type="date"
        max={filters.to}
        value={filters.from}
        onChange={(e) => onChange({ from: e.target.value })}
      />
    </Field>
    <Field label="To">
      <Input
        type="date"
        min={filters.from}
        value={filters.to}
        onChange={(e) => onChange({ to: e.target.value })}
      />
    </Field>
    <Button look="quiet" className="w-fit" onClick={onReset}>
      Reset
    </Button>
  </div>
)
