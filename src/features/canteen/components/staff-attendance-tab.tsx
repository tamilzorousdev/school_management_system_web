import { DatePicker } from '@/components/common/date-picker'
import { ErrorState } from '@/components/common/display'
import { ListToolbar } from '@/components/common/list-toolbar'
import { SegmentedControl } from '@/components/common/segmented-control'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { shiftDate, todayIso } from '@/features/hostel/components/leave-helpers'
import { useRoster } from '../api-people'
import {
  CANTEEN_ATTENDANCE_VIEWS,
  type CanteenAttendanceView,
  type CanteenStaffSearch,
  type CanteenStaffSetSearch,
} from '../search-staff'
import { StaffMonthSheet } from './staff-month-sheet'
import { StaffRosterBoard } from './staff-roster-board'
import { StaffSummaryView } from './staff-summary-view'

const VIEW_LABEL: Record<CanteenAttendanceView, string> = {
  roster: 'Daily roster',
  summary: 'Summary',
}

export function StaffAttendanceTab({
  search,
  setSearch,
  canManage,
}: {
  search: CanteenStaffSearch
  setSearch: CanteenStaffSetSearch
  canManage: boolean
}) {
  const today = todayIso()
  const date = search.date ?? today
  const to = search.to ?? today
  const from = search.from ?? shiftDate(to, -29)
  const roster = useRoster(date)

  const openMonth = (id: number) =>
    setSearch({ member: id, month: search.month ?? date.slice(0, 7) })

  return (
    <div className='grid gap-4'>
      <Card className='overflow-hidden'>
        <ListToolbar>
          <SegmentedControl
            label='Attendance view'
            value={search.view}
            options={CANTEEN_ATTENDANCE_VIEWS.map((value) => ({
              value,
              label: VIEW_LABEL[value],
            }))}
            onChange={(view) => setSearch({ view })}
          />
          {search.view === 'roster' ? (
            <DatePicker
              id='canteen-attendance-date'
              value={date}
              max={today}
              placeholder='Pick a day'
              className='sm:w-44'
              onChange={(value: string) => setSearch({ date: value || undefined })}
            />
          ) : (
            <div className='flex w-full items-center gap-2 sm:w-auto'>
              <DatePicker
                id='canteen-attendance-from'
                value={from}
                max={to}
                placeholder='From date'
                className='sm:w-40'
                onChange={(value: string) => setSearch({ from: value || undefined })}
              />
              <span className='text-xs text-muted-foreground'>to</span>
              <DatePicker
                id='canteen-attendance-to'
                value={to}
                min={from}
                max={today}
                placeholder='To date'
                align='end'
                className='sm:w-40'
                onChange={(value: string) => setSearch({ to: value || undefined })}
              />
            </div>
          )}
        </ListToolbar>
      </Card>

      {search.view === 'roster' ? (
        roster.isError && !roster.data ? (
          <ErrorState message={roster.error.message} onRetry={() => void roster.refetch()} />
        ) : !roster.data ? (
          <Skeleton className='h-64 rounded-xl' />
        ) : (
          <StaffRosterBoard
            key={roster.data.date}
            roster={roster.data}
            isToday={roster.data.date === today}
            canManage={canManage}
            onOpenMonth={openMonth}
          />
        )
      ) : (
        <StaffSummaryView from={from} to={to} onOpenMonth={openMonth} />
      )}

      <StaffMonthSheet
        memberId={search.member}
        month={search.month}
        onMonthChange={(month) => setSearch({ month })}
        onClose={() => setSearch({ member: undefined, month: undefined })}
      />
    </div>
  )
}
