import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { CalendarCheck, ShieldAlert, UsersRound } from 'lucide-react'
import { EmptyState } from '@/components/common/display'
import { Page, PageHeader } from '@/components/common/page'
import { PageTabs } from '@/components/common/page-tabs'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { can, useMe } from '@/features/auth/api'
import { StaffAttendanceTab } from '../components/staff-attendance-tab'
import { StaffListTab } from '../components/staff-list-tab'
import type { CanteenStaffSearch, CanteenStaffTab } from '../search-staff'
import { useQueryClient } from '@tanstack/react-query'
import { canteenPeopleKeys } from '../api-people'

const route = getRouteApi('/_app/canteen/staff')

const TABS: { value: CanteenStaffTab; label: string; icon: typeof UsersRound }[] = [
  { value: 'staff', label: 'Staff', icon: UsersRound },
  { value: 'attendance', label: 'Attendance', icon: CalendarCheck },
]

export function CanteenStaffPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/canteen/staff' })
  const queryClient = useQueryClient()
  const me = useMe().data
  const allowed = can(me, 'canteen.view')
  const canManage = can(me, 'canteen.manage')

  const setSearch = (patch: Partial<CanteenStaffSearch>) =>
    void navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })

  useShortcut(
    'app.refresh',
    () => void queryClient.invalidateQueries({ queryKey: canteenPeopleKeys.all })
  )

  if (me && !allowed) {
    return (
      <Page>
        <PageHeader eyebrow='Canteen' title='Canteen staff' />
        <EmptyState
          icon={ShieldAlert}
          title='No access to the canteen'
          description='Ask the school admin for the canteen permission.'
        />
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Canteen staff'
        description='The kitchen and counter team, their daily attendance and wage estimates.'
      />
      <PageTabs
        label='Canteen staff sections'
        tabs={TABS}
        value={search.tab}
        onChange={(tab) => setSearch({ tab })}
      />
      {search.tab === 'staff' ? (
        <StaffListTab
          search={search}
          setSearch={setSearch}
          canManage={canManage}
          onPage={(page) => void navigate({ search: (prev) => ({ ...prev, page }) })}
          onClear={() =>
            void navigate({ search: { tab: 'staff', view: 'roster', page: 1 }, replace: true })
          }
        />
      ) : (
        <StaffAttendanceTab search={search} setSearch={setSearch} canManage={canManage} />
      )}
    </Page>
  )
}
