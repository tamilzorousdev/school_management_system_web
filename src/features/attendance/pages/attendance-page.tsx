import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { CalendarCheck, Fingerprint, Inbox, ListChecks, UsersRound } from 'lucide-react'
import { Page, PageHeader } from '@/components/common/page'
import { PageTabs } from '@/components/common/page-tabs'
import { can, useMe } from '@/features/auth/api'
import { useMissedPunchInsights, useStaffLeaves, useStudentLeaves } from '../api'
import { LeaveTab } from '../components/leave-tab'
import { LeaveTypesTab } from '../components/leave-types-tab'
import { MissedPunchTab } from '../components/missed-punch-tab'
import { StaffTab } from '../components/staff-tab'
import { StudentsTab } from '../components/students-tab'
import { today } from '../labels'
import type { AttendanceSearch, AttendanceTab } from '../search'

const route = getRouteApi('/_app/attendance')

export function AttendancePage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/attendance' })
  const me = useMe().data
  const canManage = can(me, 'attendance.manage')
  const canApprove = can(me, 'leave.approve')
  const canEditLeaveTypes = can(me, 'schools.manage')
  const date = search.date ?? today()
  const staffWaiting = useStaffLeaves({ page: 1, limit: 1, status: 'waiting' })
  const studentWaiting = useStudentLeaves({ page: 1, limit: 1, status: 'pending' })
  const leaveWaiting =
    search.leave === 'staff' ? staffWaiting.data?.total : studentWaiting.data?.total
  const missedPunches = useMissedPunchInsights()

  const setSearch = (patch: Partial<AttendanceSearch>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })
  const go = (tab: AttendanceTab) =>
    setSearch({ tab, section_id: undefined, page: 1, search: undefined, status: undefined })
  const setDate = (next: string) =>
    setSearch({ date: next === today() ? undefined : next, section_id: undefined })

  return (
    <Page>
      <PageHeader
        eyebrow='Academics'
        title='Attendance'
        description='Daily attendance of every section, staff check-ins, leave and missed punch requests waiting for a decision and the staff leave types.'
      />
      <PageTabs
        label='Attendance sections'
        value={search.tab}
        onChange={go}
        tabs={[
          { value: 'students', label: 'Students', icon: CalendarCheck },
          { value: 'staff', label: 'Staff', icon: UsersRound },
          {
            value: 'leave',
            label: 'Leave requests',
            icon: Inbox,
            count: leaveWaiting || undefined,
          },
          {
            value: 'missed_punches',
            label: 'Missed punches',
            icon: Fingerprint,
            count: missedPunches.data?.pending || undefined,
          },
          { value: 'leave_types', label: 'Leave types', icon: ListChecks },
        ]}
      />
      {search.tab === 'students' && (
        <StudentsTab
          date={date}
          slot={{ session: search.session ?? 'morning', period: search.period }}
          onSlotChange={(slot) =>
            setSearch({
              session: slot.period || slot.session === 'morning' ? undefined : slot.session,
              period: slot.period,
              section_id: undefined,
            })
          }
          sectionId={search.section_id}
          canManage={canManage}
          onDateChange={setDate}
          onOpenSection={(section_id) => setSearch({ section_id })}
        />
      )}
      {search.tab === 'staff' && (
        <StaffTab
          date={date}
          canManage={canManage}
          page={search.staff_page ?? 1}
          search={search.staff_search}
          status={search.staff_status}
          onDateChange={(next) =>
            setSearch({
              date: next === today() ? undefined : next,
              section_id: undefined,
              staff_page: 1,
            })
          }
          onSearchChange={setSearch}
        />
      )}
      {search.tab === 'leave' && (
        <LeaveTab
          search={search}
          canDecideStaff={canApprove}
          canDecideStudent={canApprove || canManage}
          onSearchChange={(patch) => setSearch({ page: 1, ...patch })}
        />
      )}
      {search.tab === 'missed_punches' && (
        <MissedPunchTab search={search} canManage={canManage} onSearchChange={setSearch} />
      )}
      {search.tab === 'leave_types' && <LeaveTypesTab canManage={canEditLeaveTypes} />}
    </Page>
  )
}
