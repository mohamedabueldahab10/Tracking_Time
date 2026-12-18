import { PageHeader } from '../components/page'
import { KpiStrip } from '../features/live/kpi-strip'
import { LiveBoard } from '../features/live/live-board'
import { WaitingList } from '../features/live/waiting-list'
import { cairoDay, formatLongDay, noon } from '../lib/time'

export const DashboardPage = () => (
  <>
    <PageHeader title="Dashboard" text={`${formatLongDay(noon(cairoDay()))}, Cairo time`} />
    <KpiStrip />
    <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <LiveBoard />
      <WaitingList />
    </div>
  </>
)
