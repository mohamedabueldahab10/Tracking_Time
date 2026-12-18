import type { ComponentProps } from 'react'
import { useEmployees } from '../../api/queries'
import { Select } from '../../components/field'

/** "all" is the text for no choice. Leave it out when a person is required. */
type Props = ComponentProps<'select'> & { all?: string }

export function EmployeeSelect({ all, ...props }: Props) {
  const { data } = useEmployees()
  return (
    <Select {...props}>
      <option value="" disabled={all === undefined}>
        {all ?? 'Choose a person'}
      </option>
      {data?.map(({ id, name }) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </Select>
  )
}
