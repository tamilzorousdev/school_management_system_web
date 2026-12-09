import { useState } from 'react'
import {
  Armchair,
  CalendarCheck,
  CircleCheck,
  Settings2,
  Sparkles,
  Table2,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { PlusIcon } from '@/components/common/icon'
import { EmptyState, ErrorState } from '@/components/common/display'
import { InsightCards } from '@/components/common/insight-cards'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import {
  canteenSupplyApi,
  useSupplyMutation,
  useTableLayout,
  useTablesInsights,
  type MealSlot,
  type SupplyAccess,
  type TableBooking,
  type TableLayoutRow,
  type TableStatus,
} from '../api-supply'
import { BOOKING_STATUS, MEAL_SLOT, TABLE_STATUS, todayIso } from '../labels-supply'
import { BookingModal } from './tables-booking-modal'
import { ReleaseModal } from './tables-release-modal'
import { TablesSetupModal } from './tables-setup-modal'

function shownStatus(table: TableLayoutRow, date: string): TableStatus {
  if (table.booking?.status === 'seated') return 'occupied'
  if (table.booking?.status === 'reserved') return 'reserved'
  return date === todayIso() && table.status !== 'reserved' ? table.status : 'free'
}

export function TablesTab({
  date,
  slot,
  access,
}: {
  date: string
  slot: MealSlot
  access: SupplyAccess
}) {
  const layout = useTableLayout(date, slot)
  const insights = useTablesInsights()
  const [booking, setBooking] = useState<{ tableId?: number } | null>(null)
  const [setup, setSetup] = useState(false)
  const [releasing, setReleasing] = useState<TableBooking | null>(null)
  const seat = useSupplyMutation((id: number) => canteenSupplyApi.seat(id))
  const cancel = useSupplyMutation((id: number) => canteenSupplyApi.cancelBooking(id))
  const free = useSupplyMutation((id: number) => canteenSupplyApi.setTableStatus(id, 'free'))
  const data = insights.data
  const tables = layout.data ?? []

  useShortcut('app.refresh', () => void layout.refetch())

  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action()
      alerts.success(message)
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
  }

  const guestOf = (item: TableBooking) => item.guest_name ?? 'Diner'

  return (
    <div className='grid gap-4'>
      <InsightCards
        loading={insights.isPending}
        items={[
          {
            key: 'tables',
            label: 'Tables',
            value: data?.total_tables ?? 0,
            icon: Table2,
            tone: 'primary',
            hint: `${data?.free_tables ?? 0} free`,
          },
          {
            key: 'seats',
            label: 'Seats',
            value: data?.total_seats ?? 0,
            icon: Armchair,
            tone: 'info',
          },
          {
            key: 'occupied',
            label: 'Occupied seats',
            value: data?.occupied_seats ?? 0,
            icon: Users,
            tone: 'danger',
            hint: `${data?.occupied_tables ?? 0} tables`,
          },
          {
            key: 'free',
            label: 'Free seats',
            value: data?.free_seats ?? 0,
            icon: CircleCheck,
            tone: 'success',
          },
          {
            key: 'reserved',
            label: 'Reserved today',
            value: data?.reserved_today ?? 0,
            icon: CalendarCheck,
            tone: 'warning',
          },
        ]}
      />
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h2 className='text-sm font-bold'>
          {MEAL_SLOT[slot]} tables
          {layout.data ? ` · ${tables.length}` : ''}
        </h2>
        <div className='flex flex-wrap gap-2'>
          {access.manage && (
            <Button size='sm' variant='outline' onClick={() => setSetup(true)}>
              <Settings2 />
              Table setup
            </Button>
          )}
          {access.order && (
            <Button size='sm' onClick={() => setBooking({})}>
              <PlusIcon />
              Book table
            </Button>
          )}
        </div>
      </div>
      {layout.isError ? (
        <ErrorState message={layout.error.message} onRetry={() => layout.refetch()} />
      ) : layout.isPending ? (
        <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className='h-36' />
          ))}
        </div>
      ) : !tables.length ? (
        <Card>
          <EmptyState
            icon={UtensilsCrossed}
            title='No tables yet'
            description='Set up the dining hall tables to book and seat guests.'
            action={
              access.manage && (
                <Button onClick={() => setSetup(true)}>
                  <Settings2 />
                  Table setup
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <ul className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
          {tables.map((table) => {
            const status = shownStatus(table, date)
            const current = table.booking
            return (
              <li key={table.id}>
                <Card className='h-full content-start gap-3 p-4'>
                  <div className='flex items-start justify-between gap-2'>
                    <span className='grid min-w-0'>
                      <span className='truncate text-lg font-extrabold'>{table.name}</span>
                      <span className='truncate text-xs text-muted-foreground'>
                        {table.area ?? 'No area'} · {table.seats} seats
                      </span>
                    </span>
                    <Badge tone={TABLE_STATUS[status].tone} dot>
                      {TABLE_STATUS[status].label}
                    </Badge>
                  </div>
                  {current ? (
                    <div className='grid gap-0.5 rounded-md bg-muted/50 px-3 py-2 text-xs'>
                      <span className='truncate font-bold'>{guestOf(current)}</span>
                      <span className='text-muted-foreground'>
                        Party of {current.party_size} · {BOOKING_STATUS[current.status].label}
                      </span>
                    </div>
                  ) : (
                    <div className='flex items-center gap-1.5 rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground'>
                      {status === 'cleaning' ? <Sparkles className='size-3.5' /> : null}
                      {status === 'free' ? 'No booking for this meal' : TABLE_STATUS[status].label}
                    </div>
                  )}
                  {access.order && (
                    <div className='flex flex-wrap gap-2'>
                      {current?.status === 'reserved' && (
                        <>
                          <Button
                            size='sm'
                            loading={seat.isPending && seat.variables === current.id}
                            onClick={() =>
                              void run(() => seat.mutateAsync(current.id), 'Guests seated')
                            }
                          >
                            Seat
                          </Button>
                          <Button
                            size='sm'
                            variant='outline'
                            loading={cancel.isPending && cancel.variables === current.id}
                            onClick={() =>
                              void run(() => cancel.mutateAsync(current.id), 'Booking cancelled')
                            }
                          >
                            Cancel
                          </Button>
                        </>
                      )}
                      {current?.status === 'seated' && (
                        <Button size='sm' onClick={() => setReleasing(current)}>
                          Release
                        </Button>
                      )}
                      {!current && status === 'free' && (
                        <Button
                          size='sm'
                          variant='outline'
                          onClick={() => setBooking({ tableId: table.id })}
                        >
                          Book
                        </Button>
                      )}
                      {!current && (status === 'cleaning' || status === 'occupied') && (
                        <Button
                          size='sm'
                          variant='outline'
                          loading={free.isPending && free.variables === table.id}
                          onClick={() =>
                            void run(() => free.mutateAsync(table.id), 'Table marked free')
                          }
                        >
                          Mark free
                        </Button>
                      )}
                    </div>
                  )}
                </Card>
              </li>
            )
          })}
        </ul>
      )}
      <BookingModal
        open={booking !== null}
        onOpenChange={(open) => !open && setBooking(null)}
        tables={tables}
        tableId={booking?.tableId}
        date={date}
        slot={slot}
      />
      <ReleaseModal booking={releasing} onClose={() => setReleasing(null)} />
      {access.manage && <TablesSetupModal open={setup} onOpenChange={setSetup} />}
    </div>
  )
}
