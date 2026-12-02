import { CANTEEN_ATTENDANCE_STATUSES, type CanteenAttendanceStatus } from '../api-people'
import { ATTENDANCE_STATUS } from '../labels-people'
import { cn } from '@/lib/utils'

const ACTIVE: Record<CanteenAttendanceStatus, string> = {
  present: 'border-success bg-success text-white',
  half_day: 'border-warning bg-warning text-white',
  absent: 'border-destructive bg-destructive text-white',
  leave: 'border-info bg-info text-white',
}

export function StaffStatusButtons({
  name,
  value,
  disabled,
  onChange,
}: {
  name: string
  value: CanteenAttendanceStatus | null
  disabled?: boolean
  onChange: (status: CanteenAttendanceStatus) => void
}) {
  return (
    <div role='radiogroup' aria-label={`Attendance of ${name}`} className='flex flex-wrap gap-1.5'>
      {CANTEEN_ATTENDANCE_STATUSES.map((status) => {
        const selected = value === status
        return (
          <button
            key={status}
            type='button'
            role='radio'
            aria-checked={selected}
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation()
              onChange(status)
            }}
            className={cn(
              'h-8 rounded-md border px-2.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50',
              selected ? ACTIVE[status] : 'bg-card text-muted-foreground hover:bg-muted'
            )}
          >
            {ATTENDANCE_STATUS[status].label}
          </button>
        )
      })}
    </div>
  )
}
