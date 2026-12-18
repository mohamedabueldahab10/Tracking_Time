import type { EntryFilters } from '../api/types'
import { Card, PageHeader } from '../components/page'
import { EntriesTable } from '../features/entries/entries-table'
import { FilterBar } from '../features/entries/filter-bar'
import { useFilters } from '../lib/use-filters'

const ALL: EntryFilters = { employee: '', status: '', from: '', to: '', page: '1' }

export function EntriesPage() {
  const { filters, change, reset } = useFilters(ALL)
  return (
    <>
      <PageHeader title="Time entries" text="Check the hours, correct wrong times and approve." />
      <Card>
        <FilterBar filters={filters} onChange={change} onReset={reset} />
        <EntriesTable filters={filters} onPage={(page) => change({ page: String(page) })} />
      </Card>
    </>
  )
}
