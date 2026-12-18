import { Check } from 'lucide-react'
import type { Entry } from '../../api/types'
import { Pill } from '../../components/pill'

export function StatusPill({ entry }: { entry: Entry }) {
  if (!entry.clock_out) return <Pill tone="live">Running</Pill>
  if (entry.status === 'corrected') return <Pill tone="over">Corrected</Pill>
  if (entry.status === 'pending') return <Pill tone="neutral">Pending</Pill>
  return (
    <Pill tone="work">
      <Check aria-hidden /> Approved
    </Pill>
  )
}
