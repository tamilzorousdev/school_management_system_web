import { CircleOff, Plus, Wallet } from 'lucide-react'
import { Avatar } from '@/components/common/avatar'
import { DataTable, type Column } from '@/components/common/data-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useLowBalance, type LowBalance } from '../api-sales'
import { DINER_TYPE, money } from '../labels-sales'
import type { WalletActionTarget } from './wallet-action-modal'

const LIMIT = 20

export function WalletLowTab({
  page,
  onPage,
  onAction,
}: {
  page: number
  onPage: (page: number) => void
  onAction: (target: WalletActionTarget) => void
}) {
  const low = useLowBalance({ page, limit: LIMIT })

  const topup = (row: LowBalance) =>
    onAction({
      kind: 'topup',
      diner: {
        id: row.diner_id,
        name: row.name,
        card_no: row.card_no,
        balance: row.wallet_balance,
      },
    })

  const actionButton = (row: LowBalance) => (
    <Button
      size='sm'
      variant='outline'
      aria-label={`Top up ${row.name}`}
      onClick={(event) => {
        event.stopPropagation()
        topup(row)
      }}
    >
      <Plus />
      Top up
    </Button>
  )

  const columns: Column<LowBalance>[] = [
    {
      key: 'name',
      header: 'DINER',
      cell: (row) => (
        <div className='flex items-center gap-3'>
          <Avatar name={row.name} />
          <div className='grid min-w-0'>
            <span className='truncate text-[13px] font-semibold'>{row.name}</span>
            <span className='tabular truncate text-xs text-muted-foreground'>{row.card_no}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'TYPE',
      hideBelow: 'lg',
      cell: (row) => <Badge>{DINER_TYPE[row.person_type]}</Badge>,
    },
    {
      key: 'balance',
      header: 'BALANCE',
      align: 'right',
      cell: (row) => (
        <span
          className={`tabular text-[13px] font-semibold ${row.wallet_balance < 0 ? 'text-destructive' : 'text-warning'}`}
        >
          {money(row.wallet_balance)}
        </span>
      ),
    },
    { key: 'action', header: 'ACTION', align: 'right', cell: actionButton },
  ]

  return (
    <Card className='overflow-hidden'>
      <DataTable
        rows={low.data?.items ?? []}
        columns={columns}
        rowKey={(row) => row.diner_id}
        loading={low.isFetching}
        error={low.isError ? low.error.message : null}
        onRetry={() => low.refetch()}
        empty={{
          icon: low.data ? Wallet : CircleOff,
          title: 'No low balances',
          description: 'Every active diner is above the low balance limit.',
        }}
        card={(row) => (
          <div className='flex items-center justify-between gap-3 p-3'>
            <div className='flex min-w-0 items-center gap-3'>
              <Avatar name={row.name} />
              <div className='grid min-w-0'>
                <span className='truncate text-[13px] font-semibold'>{row.name}</span>
                <span className='tabular text-xs text-muted-foreground'>
                  {row.card_no} · {money(row.wallet_balance)}
                </span>
              </div>
            </div>
            {actionButton(row)}
          </div>
        )}
        pagination={{
          page,
          limit: LIMIT,
          total: low.data?.total ?? 0,
          label: 'diners',
          onPageChange: onPage,
        }}
      />
    </Card>
  )
}
