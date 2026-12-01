import { UsersRound } from 'lucide-react'
import { DataTable, type Column } from '@/components/common/data-table'
import { ErrorState } from '@/components/common/display'
import { Card } from '@/components/ui/card'
import { useAttendanceSummary, type AttendanceSummaryRow } from '../api-people'
import { percentText, STAFF_ROLE } from '../labels-people'

function RateBar({ value }: { value: number }) {
  return (
    <div className='flex items-center gap-2'>
      <div className='h-2 w-20 overflow-hidden rounded-full bg-muted'>
        <div
          className='h-full rounded-full bg-success'
          style={{ width: `${Math.min(100, Math.max(value, 0))}%` }}
        />
      </div>
      <span className='tabular text-xs font-semibold'>{percentText(value)}</span>
    </div>
  )
}

export function StaffSummaryView({
  from,
  to,
  onOpenMonth,
}: {
  from: string
  to: string
  onOpenMonth: (id: number) => void
}) {
  const summary = useAttendanceSummary({ from, to })
  const rows = summary.data?.rows ?? []

  const columns: Column<AttendanceSummaryRow>[] = [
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
    { key: 'present', header: 'PRESENT', align: 'right', cell: (row) => row.present },
    { key: 'half', header: 'HALF DAY', align: 'right', cell: (row) => row.half_day },
    {
      key: 'absent',
      header: 'ABSENT',
      align: 'right',
      cell: (row) => (
        <span className={row.absent ? 'font-bold text-destructive' : undefined}>{row.absent}</span>
      ),
    },
    { key: 'leave', header: 'LEAVE', align: 'right', cell: (row) => row.leave },
    {
      key: 'marked',
      header: 'DAYS MARKED',
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => row.marked_days,
    },
    {
      key: 'rate',
      header: 'ATTENDANCE RATE',
      cell: (row) => <RateBar value={row.attendance_rate} />,
    },
  ]

  if (summary.isError && !summary.data) {
    return <ErrorState message={summary.error.message} onRetry={() => void summary.refetch()} />
  }

  return (
    <Card className='overflow-hidden'>
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(row) => row.canteen_staff_id}
        loading={summary.isFetching}
        onRowClick={(row) => onOpenMonth(row.canteen_staff_id)}
        empty={{
          icon: UsersRound,
          title: 'No attendance in this range',
          description: 'Mark attendance on the roster first.',
        }}
        card={(row) => (
          <div className='grid gap-2 p-3'>
            <div className='flex items-start justify-between gap-2'>
              <div className='grid min-w-0'>
                <span className='truncate text-sm font-semibold'>{row.name}</span>
                <span className='text-xs text-muted-foreground'>{STAFF_ROLE[row.role]}</span>
              </div>
              <RateBar value={row.attendance_rate} />
            </div>
            <dl className='grid grid-cols-4 gap-2 text-sm'>
              {[
                ['Present', row.present],
                ['Half', row.half_day],
                ['Absent', row.absent],
                ['Leave', row.leave],
              ].map(([label, value]) => (
                <div key={label} className='grid'>
                  <dt className='text-[11px] font-semibold text-muted-foreground'>{label}</dt>
                  <dd className='tabular font-medium'>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      />
    </Card>
  )
}
