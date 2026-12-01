import { useState } from 'react'
import { CalendarDays, CheckCheck, LogIn, LogOut, Save, UsersRound } from 'lucide-react'
import { DataTable, type Column } from '@/components/common/data-table'
import { StackBar } from '@/features/hostel/components/report-parts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatTime } from '@/lib/format'
import {
  canteenPeopleApi,
  useCanteenPeopleMutation,
  type CanteenAttendanceStatus,
  type Roster,
  type RosterRow,
} from '../api-people'
import { ATTENDANCE_STATUS, STAFF_ROLE } from '../labels-people'
import { StaffStatusButtons } from './staff-status-buttons'

type Draft = Record<number, CanteenAttendanceStatus>

export function StaffRosterBoard({
  roster,
  isToday,
  canManage,
  onOpenMonth,
}: {
  roster: Roster
  isToday: boolean
  canManage: boolean
  onOpenMonth: (id: number) => void
}) {
  const [draft, setDraft] = useState<Draft>({})
  const save = useCanteenPeopleMutation(canteenPeopleApi.saveRoster)
  const checkIn = useCanteenPeopleMutation(canteenPeopleApi.checkIn)
  const checkOut = useCanteenPeopleMutation(canteenPeopleApi.checkOut)
  const changed = Object.keys(draft).length
  const summary = roster.summary

  const statusOf = (row: RosterRow) => draft[row.canteen_staff_id] ?? row.status

  const markAllPresent = () =>
    setDraft(Object.fromEntries(roster.rows.map((row) => [row.canteen_staff_id, 'present'])))

  const submit = async () => {
    try {
      await save.mutateAsync({
        date: roster.date,
        marks: Object.entries(draft).map(([id, status]) => ({
          canteen_staff_id: Number(id),
          status,
        })),
      })
      setDraft({})
      alerts.success('Attendance saved', { description: `${changed} marked` })
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
  }

  const clock = async (action: 'in' | 'out', row: RosterRow) => {
    try {
      await (action === 'in' ? checkIn : checkOut).mutateAsync(row.canteen_staff_id)
      alerts.success(action === 'in' ? 'Checked in' : 'Checked out', { description: row.name })
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
  }

  const times = (row: RosterRow) => (
    <span className='tabular text-xs text-muted-foreground'>
      {row.check_in_at ? formatTime(row.check_in_at) : '—'}
      {' to '}
      {row.check_out_at ? formatTime(row.check_out_at) : '—'}
    </span>
  )

  const rowActions = (row: RosterRow) => (
    <div className='flex flex-wrap justify-end gap-1.5'>
      {canManage && isToday && !row.check_in_at && (
        <Button
          size='sm'
          variant='outline'
          loading={checkIn.isPending && checkIn.variables === row.canteen_staff_id}
          onClick={() => void clock('in', row)}
        >
          <LogIn />
          Check in
        </Button>
      )}
      {canManage && isToday && row.check_in_at && !row.check_out_at && (
        <Button
          size='sm'
          variant='outline'
          loading={checkOut.isPending && checkOut.variables === row.canteen_staff_id}
          onClick={() => void clock('out', row)}
        >
          <LogOut />
          Check out
        </Button>
      )}
      <Button
        size='sm'
        variant='ghost'
        aria-label={`Month calendar of ${row.name}`}
        onClick={() => onOpenMonth(row.canteen_staff_id)}
      >
        <CalendarDays />
        Month
      </Button>
    </div>
  )

  const marks = (row: RosterRow) => {
    const status = statusOf(row)
    if (!canManage)
      return status ? (
        <Badge tone={ATTENDANCE_STATUS[status].tone}>{ATTENDANCE_STATUS[status].label}</Badge>
      ) : (
        <Badge>Not marked</Badge>
      )
    return (
      <StaffStatusButtons
        name={row.name}
        value={status}
        onChange={(next) => setDraft((prev) => ({ ...prev, [row.canteen_staff_id]: next }))}
      />
    )
  }

  const columns: Column<RosterRow>[] = [
    {
      key: 'name',
      header: 'STAFF',
      cell: (row) => (
        <div className='grid min-w-0'>
          <span className='truncate text-sm font-semibold'>{row.name}</span>
          <span className='text-xs text-muted-foreground'>{STAFF_ROLE[row.role]}</span>
        </div>
      ),
    },
    { key: 'status', header: 'ATTENDANCE', cell: marks },
    { key: 'times', header: 'IN / OUT', hideBelow: 'lg', cell: times },
    { key: 'action', header: 'ACTION', align: 'right', cell: rowActions },
  ]

  return (
    <div className='grid gap-4'>
      <Card className='grid gap-3 p-4'>
        <StackBar
          segments={[
            { key: 'present', label: 'Present', value: summary.present, tone: 'success' },
            { key: 'half_day', label: 'Half day', value: summary.half_day, tone: 'warning' },
            { key: 'absent', label: 'Absent', value: summary.absent, tone: 'danger' },
            { key: 'leave', label: 'Leave', value: summary.leave, tone: 'info' },
            { key: 'unmarked', label: 'Not marked', value: summary.unmarked, tone: 'neutral' },
          ]}
        />
        {canManage && (
          <div className='flex flex-wrap items-center gap-2'>
            <Button variant='outline' size='sm' onClick={markAllPresent}>
              <CheckCheck />
              Mark all present
            </Button>
            <Button
              size='sm'
              disabled={changed === 0}
              loading={save.isPending}
              onClick={() => void submit()}
            >
              <Save />
              {changed ? `Save attendance (${changed})` : 'Save attendance'}
            </Button>
            {changed > 0 && (
              <Button variant='ghost' size='sm' onClick={() => setDraft({})}>
                Discard changes
              </Button>
            )}
          </div>
        )}
      </Card>

      <Card className='overflow-hidden'>
        <DataTable
          rows={roster.rows}
          columns={columns}
          rowKey={(row) => row.canteen_staff_id}
          empty={{
            icon: UsersRound,
            title: 'No active canteen staff',
            description: 'Add staff on the Staff tab to start marking attendance.',
          }}
          card={(row) => (
            <div className='grid gap-2.5 p-3'>
              <div className='flex items-start justify-between gap-2'>
                <div className='grid min-w-0'>
                  <span className='truncate text-sm font-semibold'>{row.name}</span>
                  <span className='text-xs text-muted-foreground'>{STAFF_ROLE[row.role]}</span>
                </div>
                {times(row)}
              </div>
              {marks(row)}
              {rowActions(row)}
            </div>
          )}
        />
      </Card>
    </div>
  )
}
