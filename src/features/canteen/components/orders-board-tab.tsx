import { ChefHat, Hourglass } from 'lucide-react'
import { ErrorState } from '@/components/common/display'
import { DatePicker } from '@/components/common/date-picker'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useTokenBoard } from '../api-sales'
import { todayIso } from '../labels-sales'

function TokenColumn({
  title,
  tokens,
  tone,
  icon: Icon,
}: {
  title: string
  tokens: string[]
  tone: 'warning' | 'success'
  icon: typeof ChefHat
}) {
  return (
    <Card className='gap-4 p-4 sm:p-6'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='flex items-center gap-2 text-lg font-extrabold'>
          <span
            className={cn(
              'grid size-9 place-items-center rounded-lg',
              tone === 'warning' ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'
            )}
          >
            <Icon className='size-5' />
          </span>
          {title}
        </h2>
        <span className='tabular text-sm font-semibold text-muted-foreground'>{tokens.length}</span>
      </div>
      {tokens.length === 0 ? (
        <p className='py-8 text-center text-sm text-muted-foreground'>No tokens right now</p>
      ) : (
        <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4'>
          {tokens.map((token) => (
            <li
              key={token}
              className={cn(
                'tabular grid place-items-center rounded-xl border py-5 text-3xl font-extrabold tracking-tight sm:text-4xl',
                tone === 'warning'
                  ? 'border-warning/30 bg-warning/10 text-warning'
                  : 'border-success/30 bg-success/10 text-success'
              )}
            >
              {token}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

export function OrdersBoardTab({
  date,
  onDateChange,
}: {
  date?: string
  onDateChange: (date?: string) => void
}) {
  const board = useTokenBoard(date)
  return (
    <div className='grid gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-sm text-muted-foreground'>Refreshes every 15 seconds.</p>
        <DatePicker
          id='board-date'
          value={date ?? todayIso()}
          onChange={(value: string) => onDateChange(value || undefined)}
          className='h-9 w-full sm:w-44'
        />
      </div>
      {board.isError && (
        <ErrorState message={board.error.message} onRetry={() => board.refetch()} />
      )}
      {board.isPending && <Skeleton className='h-64 w-full' />}
      {board.data && (
        <div className='grid gap-4 lg:grid-cols-2'>
          <TokenColumn
            title='Preparing'
            tokens={board.data.preparing}
            tone='warning'
            icon={ChefHat}
          />
          <TokenColumn title='Ready' tokens={board.data.ready} tone='success' icon={Hourglass} />
        </div>
      )}
    </div>
  )
}
