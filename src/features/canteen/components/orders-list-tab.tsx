import {
  Ban,
  CheckCheck,
  ChefHat,
  CircleOff,
  Clock,
  CreditCard,
  Hourglass,
  IndianRupee,
  MoreHorizontal,
  Receipt,
  ReceiptText,
  Undo2,
  UtensilsCrossed,
} from 'lucide-react'
import { DataTable, type Column } from '@/components/common/data-table'
import { DatePicker } from '@/components/common/date-picker'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { alerts } from '@/lib/alerts'
import { formatTime } from '@/lib/format'
import {
  canteenSalesApi,
  useOrderInsights,
  useOrders,
  useSalesMutation,
  type Order,
} from '../api-sales'
import {
  errorMessage,
  MEAL_SLOT,
  MEAL_SLOT_OPTIONS,
  money,
  NEXT_STATUS,
  ORDER_STATUS_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  todayIso,
} from '../labels-sales'
import type { CanteenOrdersSearch } from '../search-orders'
import { OrderStatusBadge, PaymentStatusBadge, TokenChip } from './orders-parts'

const LIMIT = 20

export interface OrdersTabProps {
  search: CanteenOrdersSearch
  setSearch: (patch: Partial<CanteenOrdersSearch>) => void
  setPage: (page: number) => void
  canOrder: boolean
  onNew: () => void
  onView: (order: Order) => void
  onPay: (order: Order) => void
  onCancel: (order: Order) => void
  onRefund: (order: Order) => void
}

export function OrdersListTab({
  search,
  setSearch,
  setPage,
  canOrder,
  onNew,
  onView,
  onPay,
  onCancel,
  onRefund,
}: OrdersTabProps) {
  const orders = useOrders({
    page: search.page,
    limit: LIMIT,
    search: search.search,
    date: search.date,
    status: search.status,
    slot: search.slot,
    payment_status: search.payment_status,
    sort: search.sort,
    order: search.order,
  })
  const insights = useOrderInsights(search.date)
  const move = useSalesMutation((input: { id: number; status: Order['status'] }) =>
    canteenSalesApi.changeStatus(input.id, { status: input.status })
  )
  const data = insights.data

  const toggleStatus = (status: Order['status']) =>
    setSearch({ status: search.status === status ? undefined : status, payment_status: undefined })

  const cards: Insight[] = [
    {
      key: 'total',
      label: 'Orders',
      value: data?.total ?? 0,
      hint: `${data?.placed ?? 0} waiting`,
      icon: UtensilsCrossed,
      tone: 'primary',
      active: !search.status && !search.payment_status,
      onClick: () => setSearch({ status: undefined, payment_status: undefined }),
    },
    {
      key: 'preparing',
      label: 'In the kitchen',
      value: data?.preparing ?? 0,
      hint: 'Being prepared',
      icon: ChefHat,
      tone: 'warning',
      active: search.status === 'preparing',
      onClick: () => toggleStatus('preparing'),
    },
    {
      key: 'ready',
      label: 'Ready',
      value: data?.ready ?? 0,
      hint: 'Waiting for pickup',
      icon: Hourglass,
      tone: 'success',
      active: search.status === 'ready',
      onClick: () => toggleStatus('ready'),
    },
    {
      key: 'served',
      label: 'Served',
      value: data?.served ?? 0,
      hint: `${data?.cancelled ?? 0} cancelled`,
      icon: CheckCheck,
      tone: 'info',
      active: search.status === 'served',
      onClick: () => toggleStatus('served'),
    },
    {
      key: 'revenue',
      label: 'Collected',
      value: money(data?.revenue ?? 0),
      icon: IndianRupee,
      tone: 'success',
    },
    {
      key: 'unpaid',
      label: 'Unpaid',
      value: money(data?.unpaid_amount ?? 0),
      hint: 'Show unpaid orders',
      icon: CreditCard,
      tone: 'danger',
      active: search.payment_status === 'unpaid',
      onClick: () =>
        setSearch({
          payment_status: search.payment_status === 'unpaid' ? undefined : 'unpaid',
          status: undefined,
        }),
    },
  ]

  const advance = async (order: Order, status: Order['status']) => {
    try {
      await move.mutateAsync({ id: order.id, status })
      alerts.success(`Order ${order.token_label} is now ${status}`)
    } catch (error) {
      alerts.error(errorMessage(error))
    }
  }

  const rowMenu = (order: Order) => {
    const next = NEXT_STATUS[order.status]
    const open = order.status !== 'cancelled' && order.status !== 'served'
    const canPay = order.payment_status === 'unpaid' && order.status !== 'cancelled'
    const canRefund = order.payment_status === 'paid' && order.status !== 'cancelled'
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label={`Actions for order ${order.token_label}`}
            onClick={(event) => event.stopPropagation()}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuItem onSelect={() => onView(order)}>
            <ReceiptText />
            View bill
          </DropdownMenuItem>
          {canOrder && next && (
            <DropdownMenuItem onSelect={() => void advance(order, next.status)}>
              <ChefHat />
              {next.label}
            </DropdownMenuItem>
          )}
          {canOrder && canPay && (
            <DropdownMenuItem onSelect={() => onPay(order)}>
              <CreditCard />
              Receive payment
            </DropdownMenuItem>
          )}
          {canOrder && canRefund && (
            <DropdownMenuItem onSelect={() => onRefund(order)}>
              <Undo2 />
              Refund
            </DropdownMenuItem>
          )}
          {canOrder && open && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem destructive onSelect={() => onCancel(order)}>
                <Ban />
                Cancel order
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  const who = (order: Order) => order.customer_name ?? (order.diner_id ? 'Diner' : 'Walk-in')

  const columns: Column<Order>[] = [
    {
      key: 'token_no',
      header: 'TOKEN',
      sortKey: 'token_no',
      cell: (order) => <TokenChip label={order.token_label} />,
    },
    {
      key: 'order',
      header: 'ORDER',
      cell: (order) => (
        <div className='grid min-w-0'>
          <span className='truncate text-[13px] font-semibold'>{who(order)}</span>
          <span className='truncate text-xs text-muted-foreground'>
            {order.order_no} · {order.item_count} {order.item_count === 1 ? 'line' : 'lines'}
          </span>
        </div>
      ),
    },
    {
      key: 'slot',
      header: 'SLOT',
      hideBelow: 'lg',
      cell: (order) => (
        <span className='text-[13px]'>{order.slot ? MEAL_SLOT[order.slot] : '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortKey: 'status',
      cell: (order) => <OrderStatusBadge status={order.status} />,
    },
    {
      key: 'payment',
      header: 'PAYMENT',
      cell: (order) => <PaymentStatusBadge status={order.payment_status} />,
    },
    {
      key: 'total_amount',
      header: 'TOTAL',
      sortKey: 'total_amount',
      align: 'right',
      cell: (order) => (
        <span className='tabular text-[13px] font-semibold'>{money(order.total_amount)}</span>
      ),
    },
    {
      key: 'created_at',
      header: 'TIME',
      sortKey: 'created_at',
      hideBelow: 'lg',
      cell: (order) => (
        <span className='tabular text-xs text-muted-foreground'>
          {formatTime(order.created_at)}
        </span>
      ),
    },
    { key: 'action', header: 'ACTION', align: 'right', cell: rowMenu },
  ]

  const filtered = Boolean(search.search || search.status || search.slot || search.payment_status)

  return (
    <div className='grid gap-4'>
      <InsightCards items={cards} loading={insights.isPending} />
      <Card className='overflow-hidden'>
        <ListToolbar
          summary={
            orders.data
              ? `${orders.data.total} ${orders.data.total === 1 ? 'order' : 'orders'}`
              : ''
          }
          onClear={
            filtered
              ? () =>
                  setSearch({
                    search: undefined,
                    status: undefined,
                    slot: undefined,
                    payment_status: undefined,
                  })
              : undefined
          }
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => setSearch({ search: value || undefined })}
            placeholder='Search token, order number or name'
            label='Search orders'
          />
          <DatePicker
            id='orders-date'
            value={search.date ?? todayIso()}
            onChange={(value: string) => setSearch({ date: value || undefined })}
            className='h-9 w-full sm:w-44'
          />
          <FilterSelect
            id='orders-status'
            label='Filter by status'
            allLabel='All statuses'
            value={search.status}
            options={ORDER_STATUS_OPTIONS}
            onChange={(status) => setSearch({ status: status as CanteenOrdersSearch['status'] })}
          />
          <FilterSelect
            id='orders-slot'
            label='Filter by slot'
            allLabel='All slots'
            value={search.slot}
            options={MEAL_SLOT_OPTIONS}
            onChange={(slot) => setSearch({ slot: slot as CanteenOrdersSearch['slot'] })}
          />
          <FilterSelect
            id='orders-payment'
            label='Filter by payment'
            allLabel='All payments'
            value={search.payment_status}
            options={PAYMENT_STATUS_OPTIONS}
            onChange={(payment_status) =>
              setSearch({ payment_status: payment_status as CanteenOrdersSearch['payment_status'] })
            }
          />
        </ListToolbar>
        <DataTable
          rows={orders.data?.items ?? []}
          columns={columns}
          rowKey={(order) => order.id}
          loading={orders.isFetching}
          error={orders.isError ? orders.error.message : null}
          onRetry={() => orders.refetch()}
          onRowClick={onView}
          sort={{ sort: search.sort, order: search.order ?? 'desc' }}
          onSortChange={(next) => setSearch(next as Partial<CanteenOrdersSearch>)}
          empty={{
            icon: filtered ? CircleOff : Receipt,
            title: filtered ? 'No orders match these filters' : 'No orders on this day',
            description: filtered
              ? 'Try another token or clear the filters.'
              : 'Place the first order of the day from the counter.',
            action: !filtered && canOrder && (
              <Button variant='primary' onClick={onNew}>
                New order
              </Button>
            ),
          }}
          card={(order) => (
            <div className='grid gap-2 p-3'>
              <div className='flex items-center justify-between gap-2'>
                <span className='flex min-w-0 items-center gap-2'>
                  <TokenChip label={order.token_label} />
                  <span className='truncate text-[13px] font-semibold'>{who(order)}</span>
                </span>
                {rowMenu(order)}
              </div>
              <div className='flex flex-wrap items-center gap-2'>
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.payment_status} />
                {order.slot && <Badge>{MEAL_SLOT[order.slot]}</Badge>}
              </div>
              <div className='flex items-center justify-between text-xs text-muted-foreground'>
                <span className='flex items-center gap-1'>
                  <Clock className='size-3' />
                  {formatTime(order.created_at)} · {order.order_no}
                </span>
                <span className='tabular text-[13px] font-semibold text-foreground'>
                  {money(order.total_amount)}
                </span>
              </div>
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: orders.data?.total ?? 0,
            label: 'orders',
            onPageChange: setPage,
          }}
        />
      </Card>
    </div>
  )
}
