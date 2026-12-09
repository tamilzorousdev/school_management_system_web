import { useState } from 'react'
import { ClipboardCopy, Lock, SquarePen } from 'lucide-react'
import { ChevronLeftIcon, ChevronRightIcon, EditIcon } from '@/components/common/icon'
import { DatePicker } from '@/components/common/date-picker'
import { EmptyState, ErrorState } from '@/components/common/display'
import { SegmentedControl } from '@/components/common/segmented-control'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  MEAL_SLOTS,
  useDailyMenuDay,
  useDailyMenuWeek,
  type DailyMenuEntry,
  type MealSlot,
} from '../api-menu'
import {
  PAST_MENU_MESSAGE,
  SLOT_LABEL,
  addDays,
  dayMonth,
  formatDayLabel,
  money,
  optionList,
  todayIso,
  weekStart,
  weekdayShort,
} from '../labels-menu'
import type { CanteenMenuSearch, CanteenMenuSearchPatch } from '../search-menu'
import { MenuDailyCopyModal } from './menu-daily-copy-modal'
import { MenuDailyModal } from './menu-daily-modal'

function StockBadge({ entry }: { entry: DailyMenuEntry }) {
  if (entry.quantity_limit === null) {
    return (
      <span className='text-xs text-muted-foreground'>{entry.sold_quantity} sold · no limit</span>
    )
  }
  const left = entry.remaining ?? 0
  return (
    <span className='flex items-center gap-2 text-xs text-muted-foreground'>
      {entry.sold_quantity} of {entry.quantity_limit} sold
      <Badge tone={left === 0 ? 'danger' : left <= 5 ? 'warning' : 'success'}>{left} left</Badge>
    </span>
  )
}

function EntryRow({ entry }: { entry: DailyMenuEntry }) {
  const overridden = entry.price !== null && entry.price !== entry.base_price
  return (
    <li className='flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3'>
      <div className='grid min-w-0 gap-0.5'>
        <span className='flex flex-wrap items-center gap-2'>
          <span className='truncate text-sm font-semibold'>{entry.name}</span>
          {entry.kind === 'meal' ? (
            <Badge tone='info'>Meal</Badge>
          ) : entry.is_veg ? (
            <Badge tone='success'>Veg</Badge>
          ) : (
            <Badge tone='danger'>Non-veg</Badge>
          )}
          {!entry.active && <Badge tone='neutral'>Off sale</Badge>}
        </span>
        <StockBadge entry={entry} />
      </div>
      <div className='tabular flex items-baseline gap-2 text-sm font-semibold'>
        {overridden && (
          <span className='text-xs font-normal text-muted-foreground line-through'>
            {money(entry.base_price)}
          </span>
        )}
        {money(entry.effective_price)}
      </div>
    </li>
  )
}

export function MenuDailyTab({
  search,
  onChange,
  canManage,
}: {
  search: CanteenMenuSearch
  onChange: (patch: CanteenMenuSearchPatch) => void
  canManage: boolean
}) {
  const today = todayIso()
  const date = search.date ?? today
  const slot: MealSlot = search.slot ?? 'lunch'
  const past = date < today
  const [editOpen, setEditOpen] = useState(false)
  const [copyOpen, setCopyOpen] = useState(false)

  const day = useDailyMenuDay(date, slot)
  const weekFrom = weekStart(date)
  const week = useDailyMenuWeek(weekFrom)
  const entries = day.data?.slots.find((item) => item.slot === slot)?.entries ?? []

  const goto = (next: string) => onChange({ date: next === today ? undefined : next })

  return (
    <>
      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center gap-2 border-b px-4 py-3'>
          <Button
            size='icon-sm'
            variant='outline'
            aria-label='Previous day'
            onClick={() => goto(addDays(date, -1))}
          >
            <ChevronLeftIcon />
          </Button>
          <DatePicker
            id='daily-date'
            value={date}
            clearable={false}
            className='w-44'
            onChange={(value: string) => value && goto(value)}
          />
          <Button
            size='icon-sm'
            variant='outline'
            aria-label='Next day'
            onClick={() => goto(addDays(date, 1))}
          >
            <ChevronRightIcon />
          </Button>
          {date !== today && (
            <Button variant='ghost' size='sm' onClick={() => goto(today)}>
              Today
            </Button>
          )}
          {canManage && (
            <div className='flex flex-wrap items-center gap-2 sm:ml-auto'>
              <Button variant='outline' disabled={past} onClick={() => setCopyOpen(true)}>
                <ClipboardCopy />
                Copy from another day
              </Button>
              <Button variant='primary' disabled={past} onClick={() => setEditOpen(true)}>
                <EditIcon />
                Edit menu
              </Button>
            </div>
          )}
        </div>
        <div className='overflow-x-auto border-b px-4 py-3'>
          <SegmentedControl
            label='Meal time'
            value={slot}
            onChange={(next) => onChange({ slot: next })}
            options={optionList(SLOT_LABEL).filter((option) =>
              (MEAL_SLOTS as readonly string[]).includes(option.value)
            )}
          />
        </div>
        {past && (
          <p className='flex items-center gap-2 border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground'>
            <Lock className='size-3.5' />
            {PAST_MENU_MESSAGE}. This day is read only.
          </p>
        )}
        {day.isError ? (
          <ErrorState message={day.error.message} onRetry={() => day.refetch()} />
        ) : day.isPending ? (
          <div className='grid gap-2 p-4'>
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className='h-12' />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            icon={SquarePen}
            title={`Nothing scheduled for ${SLOT_LABEL[slot].toLowerCase()}`}
            description={`${formatDayLabel(date)} has no ${SLOT_LABEL[slot].toLowerCase()} menu yet.`}
            action={
              canManage &&
              !past && (
                <Button variant='primary' onClick={() => setEditOpen(true)}>
                  <EditIcon />
                  Plan this menu
                </Button>
              )
            }
          />
        ) : (
          <ul className='divide-y'>
            {entries.map((entry) => (
              <EntryRow key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
      </Card>

      <section className='grid gap-3' aria-label='Week overview'>
        <div className='flex items-center justify-between gap-2'>
          <h2 className='text-sm font-bold'>Week overview</h2>
          <span className='text-xs text-muted-foreground'>
            {dayMonth(weekFrom)} to {dayMonth(addDays(weekFrom, 6))}
          </span>
        </div>
        {week.isError ? (
          <Card>
            <ErrorState message={week.error.message} onRetry={() => week.refetch()} />
          </Card>
        ) : (
          <div className='grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7'>
            {week.isPending
              ? Array.from({ length: 7 }, (_, index) => <Skeleton key={index} className='h-28' />)
              : week.data.map((item) => {
                  const selected = item.date === date
                  return (
                    <button
                      key={item.date}
                      type='button'
                      onClick={() => goto(item.date)}
                      aria-pressed={selected}
                      className={cn(
                        'grid content-start gap-2 rounded-lg border bg-card p-3 text-left transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/40',
                        selected && 'border-primary/50 ring-2 ring-primary/30',
                        item.date < today && 'opacity-70'
                      )}
                    >
                      <span className='flex items-baseline justify-between gap-2'>
                        <span className='text-sm font-bold'>{weekdayShort(item.date)}</span>
                        <span className='text-xs text-muted-foreground'>{dayMonth(item.date)}</span>
                      </span>
                      <span className='grid gap-0.5 text-xs'>
                        {MEAL_SLOTS.map((name) => {
                          const count =
                            item.slots.find((entry) => entry.slot === name)?.entries.length ?? 0
                          return (
                            <span key={name} className='flex items-center justify-between gap-2'>
                              <span className='text-muted-foreground'>{SLOT_LABEL[name]}</span>
                              <span
                                className={cn(
                                  'tabular font-semibold',
                                  count === 0 && 'text-muted-foreground'
                                )}
                              >
                                {count}
                              </span>
                            </span>
                          )
                        })}
                      </span>
                    </button>
                  )
                })}
          </div>
        )}
      </section>

      <MenuDailyModal
        open={editOpen}
        onOpenChange={setEditOpen}
        date={date}
        slot={slot}
        entries={entries}
      />
      <MenuDailyCopyModal open={copyOpen} onOpenChange={setCopyOpen} date={date} slot={slot} />
    </>
  )
}
