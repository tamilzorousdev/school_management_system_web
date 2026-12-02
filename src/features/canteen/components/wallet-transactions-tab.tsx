import { CircleOff, Plus, ReceiptText, SlidersHorizontal, Undo2, Wallet } from 'lucide-react'
import { DataTable, type Column } from '@/components/common/data-table'
import { FilterSelect, ListToolbar } from '@/components/common/list-toolbar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatDateTime } from '@/lib/format'
import { useDiner, useWalletTransactions, type WalletTransaction } from '../api-sales'
import { money, TOPUP_MODE, WALLET_KIND, WALLET_KIND_OPTIONS } from '../labels-sales'
import type { CanteenWalletSearch } from '../search-wallet'
import { DinerPicker } from './orders-diner-picker'
import type { WalletActionTarget } from './wallet-action-modal'

const LIMIT = 20

export function WalletTransactionsTab({
  search,
  setSearch,
  setPage,
  onAction,
}: {
  search: CanteenWalletSearch
  setSearch: (patch: Partial<CanteenWalletSearch>) => void
  setPage: (page: number) => void
  onAction: (target: WalletActionTarget) => void
}) {
  const dinerId = search.diner_id ?? null
  const diner = useDiner(dinerId)
  const transactions = useWalletTransactions(dinerId, {
    page: search.page,
    limit: LIMIT,
    kind: search.kind,
    sort: search.sort,
    order: search.order,
  })
  const person = diner.data

  const target = (kind: WalletActionTarget['kind']): WalletActionTarget => ({
    kind,
    diner: person
      ? {
          id: person.id,
          name: person.person.name,
          card_no: person.card_no,
          balance: person.wallet_balance,
        }
      : undefined,
  })

  const columns: Column<WalletTransaction>[] = [
    {
      key: 'created_at',
      header: 'WHEN',
      sortKey: 'created_at',
      cell: (row) => (
        <span className='text-xs text-muted-foreground'>{formatDateTime(row.created_at)}</span>
      ),
    },
    {
      key: 'kind',
      header: 'TYPE',
      cell: (row) => <Badge tone={WALLET_KIND[row.kind].tone}>{WALLET_KIND[row.kind].label}</Badge>,
    },
    {
      key: 'detail',
      header: 'DETAIL',
      hideBelow: 'lg',
      cell: (row) => (
        <span className='truncate text-xs text-muted-foreground'>
          {[row.mode ? TOPUP_MODE[row.mode] : null, row.reference, row.note]
            .filter(Boolean)
            .join(' · ') || '—'}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'AMOUNT',
      sortKey: 'amount',
      align: 'right',
      cell: (row) => (
        <span
          className={`tabular text-[13px] font-semibold ${row.amount < 0 ? 'text-destructive' : 'text-success'}`}
        >
          {row.amount > 0 ? '+' : ''}
          {money(row.amount)}
        </span>
      ),
    },
    {
      key: 'balance_after',
      header: 'BALANCE',
      align: 'right',
      cell: (row) => <span className='tabular text-[13px]'>{money(row.balance_after)}</span>,
    },
  ]

  return (
    <div className='grid gap-4'>
      <Card className='gap-3 p-4'>
        <div className='grid gap-3 sm:grid-cols-[minmax(0,22rem)_1fr] sm:items-end'>
          <div className='grid gap-1.5'>
            <label htmlFor='wallet-statement-diner' className='text-xs font-semibold'>
              Diner
            </label>
            <DinerPicker
              key={dinerId ?? 'none'}
              id='wallet-statement-diner'
              value={dinerId ? String(dinerId) : undefined}
              initial={
                person
                  ? { value: String(person.id), label: person.person.name, hint: person.card_no }
                  : null
              }
              onChange={(value) => setSearch({ diner_id: value ? Number(value) : undefined })}
            />
          </div>
          {person && (
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <span className='grid'>
                <span className='text-xs font-semibold text-muted-foreground'>Balance</span>
                <span className='tabular text-2xl font-extrabold'>
                  {money(person.wallet_balance)}
                </span>
              </span>
              <div className='flex flex-wrap gap-2'>
                <Button variant='outline' size='sm' onClick={() => onAction(target('topup'))}>
                  <Plus />
                  Top up
                </Button>
                <Button variant='outline' size='sm' onClick={() => onAction(target('refund'))}>
                  <Undo2 />
                  Refund
                </Button>
                <Button variant='outline' size='sm' onClick={() => onAction(target('adjustment'))}>
                  <SlidersHorizontal />
                  Adjust
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {dinerId === null ? (
        <Card className='grid place-items-center gap-2 px-4 py-14 text-center'>
          <span className='grid size-10 place-items-center rounded-full bg-muted text-muted-foreground'>
            <ReceiptText className='size-5' />
          </span>
          <p className='text-sm font-semibold'>Choose a diner to see the wallet statement</p>
          <p className='text-sm text-muted-foreground'>Search by name or meal card number.</p>
        </Card>
      ) : (
        <Card className='overflow-hidden'>
          <ListToolbar
            summary={transactions.data ? `${transactions.data.total} entries` : ''}
            onClear={search.kind ? () => setSearch({ kind: undefined }) : undefined}
          >
            <FilterSelect
              id='wallet-kind'
              label='Filter by type'
              allLabel='All types'
              value={search.kind}
              options={WALLET_KIND_OPTIONS}
              onChange={(kind) => setSearch({ kind: kind as CanteenWalletSearch['kind'] })}
            />
          </ListToolbar>
          <DataTable
            rows={transactions.data?.items ?? []}
            columns={columns}
            rowKey={(row) => row.id}
            loading={transactions.isFetching}
            error={transactions.isError ? transactions.error.message : null}
            onRetry={() => transactions.refetch()}
            sort={{ sort: search.sort, order: search.order ?? 'desc' }}
            onSortChange={(next) => setSearch(next as Partial<CanteenWalletSearch>)}
            empty={{
              icon: search.kind ? CircleOff : Wallet,
              title: search.kind ? 'No entries of this type' : 'No wallet entries yet',
              description: 'Top-ups, purchases and refunds appear here.',
            }}
            card={(row) => (
              <div className='grid gap-1.5 p-3'>
                <div className='flex items-center justify-between gap-2'>
                  <Badge tone={WALLET_KIND[row.kind].tone}>{WALLET_KIND[row.kind].label}</Badge>
                  <span
                    className={`tabular text-[13px] font-semibold ${row.amount < 0 ? 'text-destructive' : 'text-success'}`}
                  >
                    {row.amount > 0 ? '+' : ''}
                    {money(row.amount)}
                  </span>
                </div>
                <div className='flex items-center justify-between text-xs text-muted-foreground'>
                  <span>{formatDateTime(row.created_at)}</span>
                  <span className='tabular'>Balance {money(row.balance_after)}</span>
                </div>
                {row.note && <span className='text-xs text-muted-foreground'>{row.note}</span>}
              </div>
            )}
            pagination={{
              page: search.page,
              limit: LIMIT,
              total: transactions.data?.total ?? 0,
              label: 'entries',
              onPageChange: setPage,
            }}
          />
        </Card>
      )}
    </div>
  )
}
