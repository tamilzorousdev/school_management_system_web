import { useState } from 'react'
import { MonthGrid, type MonthGridTone } from '@/components/common/month-grid'
import { ErrorState } from '@/components/common/display'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { todayIso } from '@/features/hostel/components/leave-helpers'
import { formatTime } from '@/lib/format'
import { useStaffMonth, type CanteenAttendanceStatus } from '../api-people'
import { ATTENDANCE_STATUS, money, percentText } from '../labels-people'

const TONE: Record<CanteenAttendanceStatus, MonthGridTone> = {
  present: 'success',
  half_day: 'warning',
  absent: 'danger',
  leave: 'primary',
}

export function StaffMonthSheet({
  memberId,
  month,
  onMonthChange,
  onClose,
}: {
  memberId: number | undefined
  month: string | undefined
  onMonthChange: (month: string) => void
  onClose: () => void
}) {
  const [shownId, setShownId] = useState(memberId)
  if (memberId && memberId !== shownId) setShownId(memberId)
  const today = todayIso()
  const shownMonth = month ?? today.slice(0, 7)
  const query = useStaffMonth(shownId, shownMonth)
  const data = query.data

  const facts = data
    ? [
        { label: 'Present', value: data.present },
        { label: 'Half day', value: data.half_day },
        { label: 'Absent', value: data.absent },
        { label: 'Leave', value: data.leave },
        { label: 'Attendance rate', value: percentText(data.attendance_rate) },
        { label: 'Wage estimate', value: money(data.wage_estimate) },
      ]
    : []

  return (
    <Sheet open={Boolean(memberId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='sm:max-w-3xl'>
        <SheetHeader>
          <SheetTitle>{data?.name ?? 'Attendance'}</SheetTitle>
          <SheetDescription>
            {data
              ? `Daily wage ${money(data.daily_wage)} · present days in full, half days at half`
              : 'Loading'}
          </SheetDescription>
        </SheetHeader>
        <SheetBody>
          {query.isError && !data ? (
            <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
          ) : !data ? (
            <div className='grid gap-3'>
              <Skeleton className='h-20' />
              <Skeleton className='h-64' />
            </div>
          ) : (
            <div className='grid gap-5'>
              <dl className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
                {facts.map((fact) => (
                  <div key={fact.label} className='grid gap-0.5 rounded-lg border bg-card p-3'>
                    <dt className='text-[11px] font-semibold text-muted-foreground'>
                      {fact.label}
                    </dt>
                    <dd className='tabular text-lg font-extrabold'>{fact.value}</dd>
                  </div>
                ))}
              </dl>
              <MonthGrid
                month={shownMonth}
                today={today}
                loading={query.isFetching}
                onMonthChange={onMonthChange}
                emptyText='No attendance marked this month'
                items={data.days
                  .filter((day) => day.status)
                  .map((day) => {
                    const status = day.status as CanteenAttendanceStatus
                    return {
                      key: day.date,
                      date: day.date,
                      label: ATTENDANCE_STATUS[status].label,
                      hint: day.check_in_at
                        ? `In ${formatTime(day.check_in_at)}${day.check_out_at ? ` · out ${formatTime(day.check_out_at)}` : ''}`
                        : (day.note ?? undefined),
                      tone: TONE[status],
                    }
                  })}
              />
            </div>
          )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}
