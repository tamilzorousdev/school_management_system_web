import { Banknote, CircleOff, Landmark, Receipt, Undo2 } from 'lucide-react'
import { DataTable, type Column } from '@/components/common/data-table'
import { DatePicker } from '@/components/common/date-picker'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar } from '@/components/common/list-toolbar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { formatDateTime } from '@/lib/format'
import { usePaymentSummary, usePayments, type PaymentLedger } from '../api-sales'
import { money, PAYMENT_MODE, PAYMENT_MODE_OPTIONS, todayIso } from '../labels-sales'
import type { CanteenOrdersSearch } from '../search-orders'
import { TokenChip } from './orders-parts'

const LIMIT = 20

export function OrdersPaymentsTab({
  search,
  setSearch,
  setPage,
}: {
  search: CanteenOrdersSearch
  setSearch: (patch: Partial<CanteenOrdersSearch>) => void
  setPage: (page: number) => void
}) {
  const payments = usePayments({
    page: search.page,
    limit: LIMIT,
    from: search.from,
    to: search.to,
    mode: search.mode,
    is_refund: search.refunds,
    sort: search.sort,
    order: search.order,
  })
  const summary = usePaymentSummary(search.from, search.to)
  const data = summary.data
  const today = todayIso()

  const cards: Insight[] = [
    {
      key: 'collections',
      label: 'Collections',
      value: money(data?.collections ?? 0),
      icon: Banknote,
      tone: 'success',
      active: search.refunds === false,
      onClick: () => setSearch({ refunds: search.refunds === false ? undefined : false }),
    },
    {
      key: 'refunds',
      label: 'Refunds',
      value: money(data?.refunds ?? 0),
      icon: Undo2,
      tone: 'danger',
      active: search.refunds === true,
      onClick: () => setSearch({ refunds: search.refunds === true ? undefined : true }),
    },
    {
      key: 'net',
      label: 'Net',
      value: money(data?.net ?? 0),
      icon: Landmark,
      tone: 'primary',
    },
    ...(data?.by_mode ?? []).slice(0, 3).map((entry): Insight => ({
      key: entry.mode,
      label: PAYMENT_MODE[entry.mode],
      value: money(entry.net),
      hint: `${money(entry.collections)} in`,
      icon: Receipt,
      tone: 'info',
      active: search.mode === entry.mode,
      onClick: () => setSearch({ mode: search.mode === entry.mode ? undefined : entry.mode }),
    })),
  ]

  const columns: Column<PaymentLedger>[] = [
    {
      key: 'created_at',
      header: 'WHEN',
      sortKey: 'created_at',
      cell: (payment) => (
        <span className='text-xs text-muted-foreground'>{formatDateTime(payment.created_at)}</span>
      ),
    },
    {
      key: 'receipt_no',
      header: 'RECEIPT',
      sortKey: 'receipt_no',
      cell: (payment) => (
        <div className='grid min-w-0'>
          <span className='truncate text-[13px] font-semibold'>{payment.receipt_no}</span>
          <span className='truncate text-xs text-muted-foreground'>{payment.order_no}</span>
        </div>
      ),
    },
    {
      key: 'token',
      header: 'TOKEN',
      hideBelow: 'lg',
      cell: (payment) => <TokenChip label={payment.token_label} />,
    },
    {
      key: 'mode',
      header: 'MODE',
      cell: (payment) => (
        <span className='flex items-center gap-2'>
          <span className='text-[13px]'>{PAYMENT_MODE[payment.mode]}</span>
          {payment.is_refund && <Badge tone='danger'>Refund</Badge>}
        </span>
      ),
    },
    {
      key: 'reference',
      header: 'REFERENCE',
      hideBelow: 'xl',
      cell: (payment) => (
        <span className='text-xs text-muted-foreground'>{payment.reference ?? '—'}</span>
      ),
    },
    {
      key: 'amount',
      header: 'AMOUNT',
      sortKey: 'amount',
      align: 'right',
      cell: (payment) => (
        <span
          className={`tabular text-[13px] font-semibold ${payment.is_refund ? 'text-destructive' : ''}`}
        >
          {money(payment.amount)}
        </span>
      ),
    },
  ]

  const filtered = Boolean(search.from || search.to || search.mode || search.refunds !== undefined)

  return (
    <div className='grid gap-4'>
      <InsightCards items={cards} loading={summary.isPending} />
      <Card className='overflow-hidden'>
        <ListToolbar
          summary={payments.data ? `${payments.data.total} entries` : ''}
          onClear={
            filtered
              ? () =>
                  setSearch({ from: undefined, to: undefined, mode: undefined, refunds: undefined })
              : undefined
          }
        >
          <DatePicker
            id='payments-from'
            value={search.from ?? today}
            max={search.to}
            onChange={(value: string) => setSearch({ from: value || undefined })}
            className='h-9 w-full sm:w-44'
          />
          <DatePicker
            id='payments-to'
            value={search.to ?? today}
            min={search.from}
            onChange={(value: string) => setSearch({ to: value || undefined })}
            className='h-9 w-full sm:w-44'
          />
          <FilterSelect
            id='payments-mode'
            label='Filter by mode'
            allLabel='All modes'
            value={search.mode}
            options={PAYMENT_MODE_OPTIONS}
            onChange={(mode) => setSearch({ mode: mode as CanteenOrdersSearch['mode'] })}
          />
        </ListToolbar>
        <DataTable
          rows={payments.data?.items ?? []}
          columns={columns}
          rowKey={(payment) => payment.id}
          loading={payments.isFetching}
          error={payments.isError ? payments.error.message : null}
          onRetry={() => payments.refetch()}
          sort={{ sort: search.sort, order: search.order ?? 'desc' }}
          onSortChange={(next) => setSearch(next as Partial<CanteenOrdersSearch>)}
          empty={{
            icon: filtered ? CircleOff : Receipt,
            title: filtered ? 'No payments match these filters' : 'No payments yet',
            description: 'Payments and refunds appear here as orders are billed.',
          }}
          card={(payment) => (
            <div className='grid gap-1.5 p-3'>
              <div className='flex items-center justify-between gap-2'>
                <span className='flex items-center gap-2'>
                  <TokenChip label={payment.token_label} />
                  <span className='text-[13px] font-semibold'>{payment.receipt_no}</span>
                </span>
                <span
                  className={`tabular text-[13px] font-semibold ${payment.is_refund ? 'text-destructive' : ''}`}
                >
                  {money(payment.amount)}
                </span>
              </div>
              <div className='flex items-center justify-between text-xs text-muted-foreground'>
                <span>
                  {PAYMENT_MODE[payment.mode]}
                  {payment.is_refund ? ' · Refund' : ''}
                </span>
                <span>{formatDateTime(payment.created_at)}</span>
              </div>
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: payments.data?.total ?? 0,
            label: 'payments',
            onPageChange: setPage,
          }}
        />
      </Card>
    </div>
  )
}
