import { useState } from 'react'
import { ChefHat, Clock, ListChecks, Plus, Receipt } from 'lucide-react'
import { DataTable, type Column } from '@/components/common/data-table'
import { EmptyState, ErrorState } from '@/components/common/display'
import { InsightCards } from '@/components/common/insight-cards'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useKitchenPlan,
  useKitchenQueue,
  type KitchenPlanRow,
  type MealSlot,
  type SupplyAccess,
} from '../api-supply'
import { MEAL_SLOT, qty } from '../labels-supply'
import { BatchModal, type BatchPreset } from './kitchen-batch-modal'

export function KitchenQueueTab({
  date,
  slot,
  access,
}: {
  date: string
  slot?: MealSlot
  access: SupplyAccess
}) {
  const queue = useKitchenQueue(date)
  const plan = useKitchenPlan(date, slot)
  const [preset, setPreset] = useState<BatchPreset | null>(null)

  useShortcut('app.refresh', () => {
    void queue.refetch()
    void plan.refetch()
  })

  const items = queue.data?.items ?? []
  const planColumns: Column<KitchenPlanRow>[] = [
    {
      key: 'name',
      header: 'Dish',
      cell: (row) => (
        <span className='grid min-w-0'>
          <span className='truncate font-bold'>{row.name}</span>
          <span className='text-[11px] text-muted-foreground'>{MEAL_SLOT[row.slot]}</span>
        </span>
      ),
    },
    {
      key: 'limit',
      header: 'Daily limit',
      hideBelow: 'lg',
      cell: (row) => <span className='tabular'>{row.quantity_limit ?? 'No limit'}</span>,
    },
    {
      key: 'sold',
      header: 'Sold',
      cell: (row) => <span className='tabular'>{row.sold_quantity}</span>,
    },
    {
      key: 'planned',
      header: 'Planned',
      hideBelow: 'lg',
      cell: (row) => <span className='tabular'>{row.planned_quantity}</span>,
    },
    {
      key: 'suggested',
      header: 'Suggested',
      cell: (row) => <span className='tabular font-bold'>{row.suggested_quantity}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (row) =>
        access.order && (
          <Button
            size='sm'
            variant='outline'
            disabled={row.suggested_quantity < 1}
            onClick={() =>
              setPreset({
                batch_date: date,
                slot: row.slot,
                food_item_id: row.food_item_id,
                planned_quantity: row.suggested_quantity,
              })
            }
          >
            <Plus />
            Plan batch
          </Button>
        ),
    },
  ]

  return (
    <div className='grid gap-4'>
      <InsightCards
        loading={queue.isPending}
        items={[
          {
            key: 'open',
            label: 'Open orders',
            value: queue.data?.open_orders ?? 0,
            icon: Receipt,
            tone: 'warning',
            hint: 'Waiting or being prepared',
          },
          {
            key: 'dishes',
            label: 'Dishes to prepare',
            value: items.length,
            icon: ChefHat,
            tone: 'primary',
          },
          {
            key: 'portions',
            label: 'Portions to prepare',
            value: items.reduce((sum, item) => sum + item.total_quantity, 0),
            icon: ListChecks,
            tone: 'info',
          },
        ]}
      />
      <section className='grid gap-2'>
        <h2 className='text-sm font-bold'>Preparation queue</h2>
        {queue.isError ? (
          <ErrorState message={queue.error.message} onRetry={() => queue.refetch()} />
        ) : queue.isPending ? (
          <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className='h-28' />
            ))}
          </div>
        ) : !items.length ? (
          <Card>
            <EmptyState
              icon={ChefHat}
              title='Nothing to prepare'
              description='Open orders for this day appear here, grouped by dish. This list refreshes every 20 seconds.'
            />
          </Card>
        ) : (
          <ul className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
            {items.map((item) => (
              <li key={item.food_item_id}>
                <Card className='h-full gap-3 p-4'>
                  <div className='flex items-start justify-between gap-3'>
                    <span className='min-w-0 font-bold break-words'>{item.name}</span>
                    <span className='tabular text-3xl leading-none font-extrabold text-primary'>
                      {item.total_quantity}
                    </span>
                  </div>
                  <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground'>
                    <span>{item.order_count} orders</span>
                    <span className='inline-flex items-center gap-1'>
                      <Clock className='size-3' />
                      {item.prep_minutes} min
                    </span>
                  </div>
                  <div className='flex flex-wrap gap-1'>
                    {item.tokens.map((token) => (
                      <Badge key={token} className='tabular font-mono'>
                        {token}
                      </Badge>
                    ))}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Card className='overflow-hidden'>
        <CardHeader>
          <CardTitle>Plan suggestions</CardTitle>
        </CardHeader>
        <CardContent className='p-0'>
          <DataTable
            rows={plan.data ?? []}
            columns={planColumns}
            rowKey={(row) => `${row.slot}-${row.food_item_id}`}
            loading={plan.isFetching}
            error={plan.isError ? plan.error.message : null}
            onRetry={() => plan.refetch()}
            empty={{
              icon: ListChecks,
              title: 'No dishes on the menu',
              description: 'Set the daily menu to see what the kitchen should plan.',
            }}
            card={(row) => (
              <div className='grid gap-1.5'>
                <div className='flex items-start justify-between gap-2'>
                  <span className='grid min-w-0'>
                    <span className='truncate font-bold'>{row.name}</span>
                    <span className='tabular text-xs text-muted-foreground'>
                      {MEAL_SLOT[row.slot]} · sold {row.sold_quantity} · planned{' '}
                      {qty(row.planned_quantity)}
                    </span>
                  </span>
                  <span className='tabular font-bold'>{row.suggested_quantity}</span>
                </div>
                {access.order && (
                  <Button
                    size='sm'
                    variant='outline'
                    className='justify-self-start'
                    disabled={row.suggested_quantity < 1}
                    onClick={() =>
                      setPreset({
                        batch_date: date,
                        slot: row.slot,
                        food_item_id: row.food_item_id,
                        planned_quantity: row.suggested_quantity,
                      })
                    }
                  >
                    <Plus />
                    Plan batch
                  </Button>
                )}
              </div>
            )}
          />
        </CardContent>
      </Card>
      <BatchModal
        open={preset !== null}
        onOpenChange={(open) => !open && setPreset(null)}
        batch={null}
        preset={preset ?? { batch_date: date, slot: slot ?? 'lunch' }}
      />
    </div>
  )
}
