import { useState } from 'react'
import {
  CalendarClock,
  CheckCircle2,
  CircleOff,
  ClipboardList,
  FileText,
  IndianRupee,
  PackageCheck,
  Plus,
  Truck,
} from 'lucide-react'
import { DataTable, type Column } from '@/components/common/data-table'
import { DatePicker } from '@/components/common/date-picker'
import { InsightCards } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatDate } from '@/lib/format'
import {
  PURCHASE_STATUSES,
  usePurchaseInsights,
  usePurchases,
  type Purchase,
  type SupplyAccess,
} from '../api-supply'
import { money, options, pick, PURCHASE_STATUS, stringId } from '../labels-supply'
import type { CanteenStockSearch, CanteenStockSearchPatch } from '../search-stock'
import { PurchaseModal } from './supply-purchase-modal'
import { PurchaseSheet } from './supply-purchase-sheet'
import { SupplierPicker } from './supply-shared'

const LIMIT = 20
const SORTS = ['order_date', 'total_amount', 'po_no', 'created_at'] as const

export function PurchasesTab({
  search,
  onChange,
  access,
}: {
  search: CanteenStockSearch
  onChange: (patch: CanteenStockSearchPatch) => void
  access: SupplyAccess
}) {
  const page = search.page ?? 1
  const status = pick(PURCHASE_STATUSES, search.status)
  const sort = pick(SORTS, search.sort)
  const purchases = usePurchases({
    page,
    limit: LIMIT,
    search: search.search,
    status,
    supplier_id: search.supplier_id,
    from: search.from,
    to: search.to,
    sort,
    order: search.order,
  })
  const insights = usePurchaseInsights()
  const [creating, setCreating] = useState(false)
  const filtered = Boolean(
    search.search || status || search.supplier_id || search.from || search.to
  )
  const data = insights.data

  useShortcut('app.refresh', () => void purchases.refetch())

  const toggle = (next: (typeof PURCHASE_STATUSES)[number]) =>
    onChange({ status: status === next ? undefined : next })

  const statusBadge = (purchase: Purchase) => (
    <Badge tone={PURCHASE_STATUS[purchase.status].tone} dot>
      {PURCHASE_STATUS[purchase.status].label}
    </Badge>
  )

  const columns: Column<Purchase>[] = [
    {
      key: 'po',
      header: 'Order',
      sortKey: 'po_no',
      cell: (purchase) => (
        <span className='grid min-w-0'>
          <span className='truncate font-mono text-xs font-bold'>{purchase.po_no}</span>
          <span className='truncate text-[11px] text-muted-foreground'>
            {purchase.supplier.name}
          </span>
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Ordered',
      sortKey: 'order_date',
      hideBelow: 'lg',
      cell: (purchase) => (
        <span className='grid'>
          <span className='tabular'>{formatDate(purchase.order_date)}</span>
          {purchase.expected_date && (
            <span className='text-[11px] text-muted-foreground'>
              Due {formatDate(purchase.expected_date)}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      hideBelow: 'xl',
      cell: (purchase) => <span className='tabular'>{purchase.line_count}</span>,
    },
    {
      key: 'total',
      header: 'Total',
      sortKey: 'total_amount',
      align: 'right',
      cell: (purchase) => <span className='tabular font-bold'>{money(purchase.total_amount)}</span>,
    },
    { key: 'status', header: 'Status', cell: statusBadge },
  ]

  return (
    <div className='grid gap-4'>
      <InsightCards
        loading={insights.isPending}
        items={[
          {
            key: 'draft',
            label: 'Drafts',
            value: data?.draft ?? 0,
            icon: FileText,
            tone: 'neutral',
            hint: 'Show these',
            active: status === 'draft',
            onClick: () => toggle('draft'),
          },
          {
            key: 'ordered',
            label: 'Ordered',
            value: data?.ordered ?? 0,
            icon: Truck,
            tone: 'info',
            hint: 'Waiting for delivery',
            active: status === 'ordered',
            onClick: () => toggle('ordered'),
          },
          {
            key: 'partial',
            label: 'Partly received',
            value: data?.partial ?? 0,
            icon: PackageCheck,
            tone: 'warning',
            hint: 'Show these',
            active: status === 'partial',
            onClick: () => toggle('partial'),
          },
          {
            key: 'received',
            label: 'Received',
            value: data?.received ?? 0,
            icon: CheckCircle2,
            tone: 'success',
            hint: 'Show these',
            active: status === 'received',
            onClick: () => toggle('received'),
          },
          {
            key: 'overdue',
            label: 'Overdue',
            value: data?.overdue ?? 0,
            icon: CalendarClock,
            tone: 'danger',
            hint: 'Past expected date',
          },
          {
            key: 'month',
            label: 'This month',
            value: money(data?.month_total ?? 0),
            icon: IndianRupee,
            tone: 'primary',
            hint: `${data?.open_orders ?? 0} open orders`,
          },
        ]}
      />
      <Card className='overflow-hidden'>
        <ListToolbar
          summary={purchases.data ? `${purchases.data.total} orders` : ''}
          onClear={
            filtered
              ? () =>
                  onChange({
                    search: undefined,
                    status: undefined,
                    supplier_id: undefined,
                    from: undefined,
                    to: undefined,
                  })
              : undefined
          }
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => onChange({ search: value || undefined })}
            placeholder='Order number or note'
            label='Search purchase orders'
          />
          <FilterSelect
            id='purchase-status-filter'
            label='Filter by status'
            allLabel='All statuses'
            value={status}
            options={options(PURCHASE_STATUS)}
            onChange={(value) => onChange({ status: pick(PURCHASE_STATUSES, value) })}
          />
          <SupplierPicker
            id='purchase-supplier-filter'
            label='Filter by supplier'
            allLabel='All suppliers'
            value={stringId(search.supplier_id)}
            onChange={(value) => onChange({ supplier_id: value ? Number(value) : undefined })}
          />
          <DatePicker
            id='purchase-from'
            size='sm'
            value={search.from ?? ''}
            max={search.to}
            placeholder='From'
            clearable
            className='w-36'
            onChange={(value: string) => onChange({ from: value || undefined })}
          />
          <DatePicker
            id='purchase-to'
            size='sm'
            value={search.to ?? ''}
            min={search.from}
            placeholder='To'
            clearable
            className='w-36'
            onChange={(value: string) => onChange({ to: value || undefined })}
          />
          {access.stock && (
            <Button size='sm' onClick={() => setCreating(true)}>
              <Plus />
              New order
            </Button>
          )}
        </ListToolbar>
        <DataTable
          rows={purchases.data?.items ?? []}
          columns={columns}
          rowKey={(purchase) => purchase.id}
          loading={purchases.isFetching}
          error={purchases.isError ? purchases.error.message : null}
          onRetry={() => purchases.refetch()}
          onRowClick={(purchase) => onChange({ open: purchase.id, page: search.page })}
          sort={{ sort: sort ?? 'created_at', order: search.order ?? 'desc' }}
          onSortChange={(next) => onChange({ sort: next.sort, order: next.order })}
          empty={{
            icon: filtered ? CircleOff : ClipboardList,
            title: filtered ? 'No purchase orders match' : 'No purchase orders yet',
            description: filtered
              ? 'Try another search or clear the filters.'
              : 'Order stock from a supplier and receive it here.',
            action: !filtered && access.stock && (
              <Button onClick={() => setCreating(true)}>
                <Plus />
                New order
              </Button>
            ),
          }}
          card={(purchase) => (
            <div className='grid gap-1.5'>
              <div className='flex items-start justify-between gap-2'>
                <span className='grid min-w-0'>
                  <span className='truncate font-mono text-xs font-bold'>{purchase.po_no}</span>
                  <span className='truncate text-xs text-muted-foreground'>
                    {purchase.supplier.name}
                  </span>
                </span>
                {statusBadge(purchase)}
              </div>
              <span className='tabular text-xs text-muted-foreground'>
                {formatDate(purchase.order_date)} · {purchase.line_count} items ·{' '}
                {money(purchase.total_amount)}
              </span>
            </div>
          )}
          pagination={
            purchases.data
              ? {
                  page,
                  limit: LIMIT,
                  total: purchases.data.total,
                  label: 'orders',
                  onPageChange: (next) => onChange({ page: next }),
                }
              : undefined
          }
        />
        <PurchaseModal
          open={creating}
          onOpenChange={setCreating}
          onCreated={(id) => onChange({ open: id, page: search.page })}
        />
        <PurchaseSheet
          id={search.open}
          onClose={() => onChange({ open: undefined, page: search.page })}
          access={access}
        />
      </Card>
    </div>
  )
}
