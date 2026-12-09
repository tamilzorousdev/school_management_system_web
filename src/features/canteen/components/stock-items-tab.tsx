import { useState } from 'react'
import {
  CalendarClock,
  CircleOff,
  Package,
  PackageX,
} from 'lucide-react'
import {
  AlertTriangleIcon,
  DocumentClockIcon,
  EditIcon,
  PlusIcon,
  RupeeCircleIcon,
  SettingsSlidersIcon,
  TrashIcon,
} from '@/components/common/icon'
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
import { formatDate } from '@/lib/format'
import {
  canteenSupplyApi,
  STOCK_STATES,
  useStockInsights,
  useStockItems,
  useSupplyMutation,
  type StockItem,
  type SupplyAccess,
} from '../api-supply'
import { expiryText, money, options, pick, qty, STOCK_STATE, stringId } from '../labels-supply'
import type { CanteenStockSearch, CanteenStockSearchPatch } from '../search-stock'
import { StockAdjustModal } from './stock-adjust-modal'
import { StockItemModal } from './stock-item-modal'
import { StockMovementsSheet } from './stock-movements-sheet'
import { RowActions, SupplierPicker } from './supply-shared'

const LIMIT = 20
const SORTS = ['name', 'quantity', 'expiry_date', 'cost_per_unit', 'created_at'] as const
const EXPIRING_DAYS = 7

export function StockItemsTab({
  search,
  onChange,
  access,
}: {
  search: CanteenStockSearch
  onChange: (patch: CanteenStockSearchPatch) => void
  access: SupplyAccess
}) {
  const page = search.page ?? 1
  const state = pick(STOCK_STATES, search.state)
  const sort = pick(SORTS, search.sort)
  const items = useStockItems({
    page,
    limit: LIMIT,
    search: search.search,
    status: state,
    expiring_within_days: search.expiring ? EXPIRING_DAYS : undefined,
    supplier_id: search.supplier_id,
    sort,
    order: search.order,
  })
  const insights = useStockInsights()
  const [editing, setEditing] = useState<StockItem | 'new' | null>(null)
  const [adjusting, setAdjusting] = useState<StockItem | null>(null)
  const [deleting, setDeleting] = useState<StockItem | null>(null)
  const remove = useSupplyMutation((id: number) => canteenSupplyApi.deleteStockItem(id))
  const filtered = Boolean(search.search || state || search.expiring || search.supplier_id)
  const data = insights.data
  const movementsItem = items.data?.items.find((item) => item.id === search.movements) ?? null

  useShortcut('app.refresh', () => void items.refetch())

  const toggleState = (next: (typeof STOCK_STATES)[number]) =>
    onChange({ state: state === next ? undefined : next, expiring: undefined })

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await remove.mutateAsync(deleting.id)
      alerts.success('Stock item deleted')
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
    setDeleting(null)
  }

  const statusBadge = (item: StockItem) => (
    <Badge tone={STOCK_STATE[item.status].tone} dot>
      {STOCK_STATE[item.status].label}
    </Badge>
  )

  const actions = (item: StockItem) => (
    <RowActions>
      <IconButton
        icon={<DocumentClockIcon />}
        aria-label={`Movements of ${item.name}`}
        tooltip='Movements'
        onClick={() => onChange({ movements: item.id, page: search.page })}
      />
      {access.stock && (
        <>
          <IconButton
            icon={<SettingsSlidersIcon />}
            aria-label={`Adjust ${item.name}`}
            tooltip='Adjust stock'
            onClick={() => setAdjusting(item)}
          />
          <IconButton
            icon={<EditIcon />}
            aria-label={`Edit ${item.name}`}
            tooltip='Edit'
            onClick={() => setEditing(item)}
          />
          <IconButton
            icon={<TrashIcon />}
            aria-label={`Delete ${item.name}`}
            tooltip='Delete'
            className='text-destructive hover:bg-destructive/10 hover:text-destructive'
            onClick={() => setDeleting(item)}
          />
        </>
      )}
    </RowActions>
  )

  const columns: Column<StockItem>[] = [
    {
      key: 'name',
      header: 'Item',
      sortKey: 'name',
      cell: (item) => (
        <span className='grid min-w-0'>
          <span className='truncate font-bold'>{item.name}</span>
          <span className='truncate font-mono text-[11px] text-muted-foreground'>
            {item.code ?? '—'}
            {item.supplier ? ` · ${item.supplier.name}` : ''}
          </span>
        </span>
      ),
    },
    {
      key: 'quantity',
      header: 'On hand',
      sortKey: 'quantity',
      cell: (item) => (
        <span className='grid'>
          <span className='tabular font-bold'>{qty(item.quantity_on_hand, item.unit)}</span>
          <span className='text-[11px] text-muted-foreground'>
            Reorder at {qty(item.reorder_level, item.unit)}
          </span>
        </span>
      ),
    },
    { key: 'status', header: 'Status', cell: statusBadge },
    {
      key: 'expiry',
      header: 'Expiry',
      sortKey: 'expiry_date',
      hideBelow: 'lg',
      cell: (item) => (
        <span className='grid'>
          <span className='tabular'>{formatDate(item.expiry_date)}</span>
          {item.days_to_expiry !== null && item.days_to_expiry <= EXPIRING_DAYS && (
            <span className='text-[11px] font-semibold text-warning'>
              {expiryText(item.days_to_expiry)}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'value',
      header: 'Value',
      sortKey: 'cost_per_unit',
      hideBelow: 'xl',
      cell: (item) => (
        <span className='grid'>
          <span className='tabular'>{money(item.stock_value)}</span>
          <span className='text-[11px] text-muted-foreground'>
            {money(item.cost_per_unit)} / {item.unit}
          </span>
        </span>
      ),
    },
    { key: 'actions', header: '', align: 'right', cell: actions },
  ]

  return (
    <div className='grid gap-4'>
      <InsightCards
        loading={insights.isPending}
        items={[
          {
            key: 'total',
            label: 'Stock items',
            value: data?.total_items ?? 0,
            icon: Package,
            tone: 'primary',
            active: !filtered,
            onClick: () =>
              onChange({
                state: undefined,
                expiring: undefined,
                supplier_id: undefined,
                search: undefined,
              }),
          },
          {
            key: 'out',
            label: 'Out of stock',
            value: data?.out_of_stock ?? 0,
            icon: PackageX,
            tone: 'danger',
            hint: 'Show these',
            active: state === 'out',
            onClick: () => toggleState('out'),
          },
          {
            key: 'low',
            label: 'Low stock',
            value: data?.low_stock ?? 0,
            icon: AlertTriangleIcon,
            tone: 'warning',
            hint: 'Show these',
            active: state === 'low',
            onClick: () => toggleState('low'),
          },
          {
            key: 'expiring',
            label: 'Expiring soon',
            value: data?.expiring_soon ?? 0,
            icon: CalendarClock,
            tone: 'info',
            hint: 'Within 7 days',
            active: Boolean(search.expiring),
            onClick: () =>
              onChange({ expiring: search.expiring ? undefined : true, state: undefined }),
          },
          {
            key: 'value',
            label: 'Stock value',
            value: money(data?.stock_value ?? 0),
            icon: RupeeCircleIcon,
            tone: 'success',
          },
        ]}
      />
      <Card className='overflow-hidden'>
        <ListToolbar
          summary={items.data ? `${items.data.total} items` : ''}
          onClear={
            filtered
              ? () =>
                  onChange({
                    search: undefined,
                    state: undefined,
                    expiring: undefined,
                    supplier_id: undefined,
                  })
              : undefined
          }
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => onChange({ search: value || undefined })}
            placeholder='Name or code'
            label='Search stock items'
          />
          <FilterSelect
            id='stock-state-filter'
            label='Filter by stock level'
            allLabel='All levels'
            value={state}
            options={options(STOCK_STATE)}
            onChange={(value) => onChange({ state: pick(STOCK_STATES, value) })}
          />
          <SupplierPicker
            id='stock-supplier-filter'
            label='Filter by supplier'
            allLabel='All suppliers'
            value={stringId(search.supplier_id)}
            onChange={(value) => onChange({ supplier_id: value ? Number(value) : undefined })}
          />
          {access.stock && (
            <Button size='sm' onClick={() => setEditing('new')}>
              <PlusIcon />
              Add item
            </Button>
          )}
        </ListToolbar>
        <DataTable
          rows={items.data?.items ?? []}
          columns={columns}
          rowKey={(item) => item.id}
          loading={items.isFetching}
          error={items.isError ? items.error.message : null}
          onRetry={() => items.refetch()}
          sort={{ sort: sort ?? 'name', order: search.order ?? 'asc' }}
          onSortChange={(next) => onChange({ sort: next.sort, order: next.order })}
          empty={{
            icon: filtered ? CircleOff : Package,
            title: filtered ? 'No stock items match' : 'No stock items yet',
            description: filtered
              ? 'Try another search or clear the filters.'
              : 'Add rice, oil, vegetables and everything else the kitchen uses.',
            action: !filtered && access.stock && (
              <Button onClick={() => setEditing('new')}>
                <PlusIcon />
                Add item
              </Button>
            ),
          }}
          card={(item) => (
            <div className='grid gap-1.5'>
              <div className='flex items-start justify-between gap-2'>
                <span className='grid min-w-0'>
                  <span className='truncate font-bold'>{item.name}</span>
                  <span className='tabular text-xs text-muted-foreground'>
                    {qty(item.quantity_on_hand, item.unit)} · reorder at{' '}
                    {qty(item.reorder_level, item.unit)}
                  </span>
                </span>
                {statusBadge(item)}
              </div>
              {item.days_to_expiry !== null && item.days_to_expiry <= EXPIRING_DAYS && (
                <span className='text-xs font-semibold text-warning'>
                  {expiryText(item.days_to_expiry)}
                </span>
              )}
              {actions(item)}
            </div>
          )}
          pagination={
            items.data
              ? {
                  page,
                  limit: LIMIT,
                  total: items.data.total,
                  label: 'items',
                  onPageChange: (next) => onChange({ page: next }),
                }
              : undefined
          }
        />
      </Card>
      <StockItemModal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        item={editing === 'new' ? null : editing}
      />
      <StockAdjustModal item={adjusting} onClose={() => setAdjusting(null)} />
      <StockMovementsSheet
        item={movementsItem}
        onClose={() => onChange({ movements: undefined, page: search.page })}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title='Delete stock item'
        description={`Delete ${deleting?.name ?? 'this item'}? Items used in a recipe or an open purchase cannot be deleted.`}
        confirmText='Delete'
        destructive
        loading={remove.isPending}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
