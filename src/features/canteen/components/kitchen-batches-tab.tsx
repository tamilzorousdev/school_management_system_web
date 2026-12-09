import { useState } from 'react'
import {
  Ban,
  CheckCheck,
  ChefHat,
  CircleOff,
  Flame,
  ListChecks,
  Receipt,
  Soup,
} from 'lucide-react'
import { EditIcon, PlayIcon, PlusIcon } from '@/components/common/icon'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { DataTable, type Column } from '@/components/common/data-table'
import { InsightCards } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { IconButton } from '@/components/ui/icon-button'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatTime } from '@/lib/format'
import {
  BATCH_STATUSES,
  canteenSupplyApi,
  useKitchenBatches,
  useKitchenInsights,
  useSupplyMutation,
  type KitchenBatch,
  type MealSlot,
  type SupplyAccess,
} from '../api-supply'
import { BATCH_STATUS, MEAL_SLOT, options, pick } from '../labels-supply'
import type { CanteenKitchenSearch, CanteenKitchenSearchPatch } from '../search-kitchen'
import { BatchModal } from './kitchen-batch-modal'
import { BatchCompleteModal } from './kitchen-complete-modal'
import { RowActions } from './supply-shared'

const LIMIT = 20
const SORTS = ['batch_date', 'created_at', 'planned_quantity'] as const

export function KitchenBatchesTab({
  search,
  date,
  slot,
  onChange,
  access,
}: {
  search: CanteenKitchenSearch
  date: string
  slot?: MealSlot
  onChange: (patch: CanteenKitchenSearchPatch) => void
  access: SupplyAccess
}) {
  const page = search.page ?? 1
  const status = pick(BATCH_STATUSES, search.status)
  const sort = pick(SORTS, search.sort)
  const batches = useKitchenBatches({
    page,
    limit: LIMIT,
    search: search.search,
    date,
    slot,
    status,
    sort,
    order: search.order,
  })
  const insights = useKitchenInsights(date)
  const [editing, setEditing] = useState<KitchenBatch | 'new' | null>(null)
  const [completing, setCompleting] = useState<KitchenBatch | null>(null)
  const [cancelling, setCancelling] = useState<KitchenBatch | null>(null)
  const start = useSupplyMutation((id: number) => canteenSupplyApi.startBatch(id))
  const cancel = useSupplyMutation((id: number) => canteenSupplyApi.cancelBatch(id))
  const filtered = Boolean(search.search || status)
  const data = insights.data

  useShortcut('app.refresh', () => void batches.refetch())

  const toggle = (next: (typeof BATCH_STATUSES)[number]) =>
    onChange({ status: status === next ? undefined : next })

  const begin = async (batch: KitchenBatch) => {
    try {
      await start.mutateAsync(batch.id)
      alerts.success('Batch started', { description: batch.food_item_name })
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
  }

  const confirmCancel = async () => {
    if (!cancelling) return
    try {
      await cancel.mutateAsync(cancelling.id)
      alerts.success('Batch cancelled')
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
    setCancelling(null)
  }

  const statusBadge = (batch: KitchenBatch) => (
    <Badge tone={BATCH_STATUS[batch.status].tone} dot pulse={batch.status === 'cooking'}>
      {BATCH_STATUS[batch.status].label}
    </Badge>
  )

  const actions = (batch: KitchenBatch) => {
    const live = batch.status === 'planned' || batch.status === 'cooking'
    if (!access.order || !live) return null
    return (
      <RowActions>
        {batch.status === 'planned' && (
          <IconButton
            icon={<PlayIcon />}
            aria-label={`Start ${batch.food_item_name}`}
            tooltip='Start cooking'
            loading={start.isPending && start.variables === batch.id}
            onClick={() => void begin(batch)}
          />
        )}
        {batch.status === 'cooking' && (
          <IconButton
            icon={<CheckCheck />}
            aria-label={`Complete ${batch.food_item_name}`}
            tooltip='Complete'
            onClick={() => setCompleting(batch)}
          />
        )}
        <IconButton
          icon={<EditIcon />}
          aria-label={`Edit ${batch.food_item_name}`}
          tooltip='Edit'
          onClick={() => setEditing(batch)}
        />
        <IconButton
          icon={<Ban />}
          aria-label={`Cancel ${batch.food_item_name}`}
          tooltip='Cancel batch'
          onClick={() => setCancelling(batch)}
        />
      </RowActions>
    )
  }

  const columns: Column<KitchenBatch>[] = [
    {
      key: 'dish',
      header: 'Dish',
      cell: (batch) => (
        <span className='grid min-w-0'>
          <span className='truncate font-bold'>{batch.food_item_name}</span>
          <span className='truncate text-[11px] text-muted-foreground'>
            {MEAL_SLOT[batch.slot]}
            {batch.note ? ` · ${batch.note}` : ''}
          </span>
        </span>
      ),
    },
    {
      key: 'quantity',
      header: 'Portions',
      sortKey: 'planned_quantity',
      cell: (batch) => (
        <span className='tabular'>
          {batch.status === 'done'
            ? `${batch.prepared_quantity} of ${batch.planned_quantity}`
            : batch.planned_quantity}
        </span>
      ),
    },
    {
      key: 'cook',
      header: 'Cook',
      hideBelow: 'lg',
      cell: (batch) => batch.cook?.name ?? '—',
    },
    {
      key: 'time',
      header: 'Time',
      hideBelow: 'xl',
      cell: (batch) => (
        <span className='tabular text-xs'>
          {batch.started_at ? formatTime(batch.started_at).slice(0, 5) : '—'}
          {batch.completed_at ? ` to ${formatTime(batch.completed_at).slice(0, 5)}` : ''}
        </span>
      ),
    },
    { key: 'status', header: 'Status', cell: statusBadge },
    { key: 'actions', header: '', align: 'right', cell: actions },
  ]

  return (
    <div className='grid gap-4'>
      <InsightCards
        loading={insights.isPending}
        items={[
          {
            key: 'all',
            label: 'Batches',
            value: data?.batches ?? 0,
            icon: Soup,
            tone: 'primary',
            active: !status,
            onClick: () => onChange({ status: undefined }),
          },
          {
            key: 'planned',
            label: 'Planned',
            value: data?.planned ?? 0,
            icon: ListChecks,
            tone: 'info',
            hint: 'Show these',
            active: status === 'planned',
            onClick: () => toggle('planned'),
          },
          {
            key: 'cooking',
            label: 'Cooking',
            value: data?.cooking ?? 0,
            icon: Flame,
            tone: 'warning',
            hint: 'Show these',
            active: status === 'cooking',
            onClick: () => toggle('cooking'),
          },
          {
            key: 'done',
            label: 'Done',
            value: data?.done ?? 0,
            icon: CheckCheck,
            tone: 'success',
            hint: 'Show these',
            active: status === 'done',
            onClick: () => toggle('done'),
          },
          {
            key: 'portions',
            label: 'Portions cooked',
            value: `${data?.prepared_portions ?? 0} / ${data?.planned_portions ?? 0}`,
            icon: ChefHat,
            tone: 'neutral',
          },
          {
            key: 'orders',
            label: 'Open orders',
            value: data?.open_orders ?? 0,
            icon: Receipt,
            tone: 'danger',
          },
        ]}
      />
      <Card className='overflow-hidden'>
        <ListToolbar
          summary={batches.data ? `${batches.data.total} batches` : ''}
          onClear={filtered ? () => onChange({ search: undefined, status: undefined }) : undefined}
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => onChange({ search: value || undefined })}
            placeholder='Dish or note'
            label='Search batches'
          />
          <FilterSelect
            id='batch-status-filter'
            label='Filter by status'
            allLabel='All statuses'
            value={status}
            options={options(BATCH_STATUS)}
            onChange={(value) => onChange({ status: pick(BATCH_STATUSES, value) })}
          />
          {access.order && (
            <Button size='sm' onClick={() => setEditing('new')}>
              <PlusIcon />
              Plan batch
            </Button>
          )}
        </ListToolbar>
        <DataTable
          rows={batches.data?.items ?? []}
          columns={columns}
          rowKey={(batch) => batch.id}
          loading={batches.isFetching}
          error={batches.isError ? batches.error.message : null}
          onRetry={() => batches.refetch()}
          sort={{ sort: sort ?? 'batch_date', order: search.order ?? 'desc' }}
          onSortChange={(next) => onChange({ sort: next.sort, order: next.order })}
          empty={{
            icon: filtered ? CircleOff : Soup,
            title: filtered ? 'No batches match' : 'No batches for this day',
            description: filtered
              ? 'Try another search or clear the filters.'
              : 'Plan how much of each dish the kitchen will cook.',
            action: !filtered && access.order && (
              <Button onClick={() => setEditing('new')}>
                <PlusIcon />
                Plan batch
              </Button>
            ),
          }}
          card={(batch) => (
            <div className='grid gap-1.5'>
              <div className='flex items-start justify-between gap-2'>
                <span className='grid min-w-0'>
                  <span className='truncate font-bold'>{batch.food_item_name}</span>
                  <span className='tabular text-xs text-muted-foreground'>
                    {MEAL_SLOT[batch.slot]} ·{' '}
                    {batch.status === 'done'
                      ? `${batch.prepared_quantity} of ${batch.planned_quantity}`
                      : batch.planned_quantity}{' '}
                    portions{batch.cook ? ` · ${batch.cook.name}` : ''}
                  </span>
                </span>
                {statusBadge(batch)}
              </div>
              {actions(batch)}
            </div>
          )}
          pagination={
            batches.data
              ? {
                  page,
                  limit: LIMIT,
                  total: batches.data.total,
                  label: 'batches',
                  onPageChange: (next) => onChange({ page: next }),
                }
              : undefined
          }
        />
      </Card>
      <BatchModal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        batch={editing === 'new' ? null : editing}
        preset={{ batch_date: date, slot: slot ?? 'lunch' }}
      />
      <BatchCompleteModal batch={completing} onClose={() => setCompleting(null)} />
      <ConfirmDialog
        open={Boolean(cancelling)}
        onOpenChange={(open) => !open && setCancelling(null)}
        title='Cancel batch'
        description={`Cancel the batch of ${cancelling?.food_item_name ?? 'this dish'}?`}
        confirmText='Cancel batch'
        destructive
        loading={cancel.isPending}
        onConfirm={() => void confirmCancel()}
      />
    </div>
  )
}
