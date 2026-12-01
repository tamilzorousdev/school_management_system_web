import { useState } from 'react'
import { History } from 'lucide-react'
import { DataTable, type Column } from '@/components/common/data-table'
import { FilterSelect } from '@/components/common/list-toolbar'
import { Badge } from '@/components/ui/badge'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { formatDateTime } from '@/lib/format'
import {
  STOCK_MOVEMENT_KINDS,
  useStockMovements,
  type StockItem,
  type StockMovement,
  type StockMovementKind,
} from '../api-supply'
import { MOVEMENT_KIND, options, pick, qty } from '../labels-supply'

const LIMIT = 15

export function StockMovementsSheet({
  item,
  onClose,
}: {
  item: StockItem | null
  onClose: () => void
}) {
  const [shown, setShown] = useState(item)
  if (item && item.id !== shown?.id) setShown(item)
  return (
    <Sheet open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='sm:max-w-2xl'>
        <SheetHeader>
          <SheetTitle>Stock movements</SheetTitle>
          <SheetDescription>
            {shown ? `${shown.name}: ${qty(shown.quantity_on_hand, shown.unit)} on hand` : ''}
          </SheetDescription>
        </SheetHeader>
        <SheetBody className='p-0'>
          {shown && <MovementsList key={shown.id} item={shown} />}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}

function MovementsList({ item }: { item: StockItem }) {
  const [page, setPage] = useState(1)
  const [kind, setKind] = useState<StockMovementKind | undefined>()
  const movements = useStockMovements(item.id, { page, limit: LIMIT, kind })

  const columns: Column<StockMovement>[] = [
    {
      key: 'kind',
      header: 'Type',
      cell: (row) => (
        <Badge tone={MOVEMENT_KIND[row.kind].tone}>{MOVEMENT_KIND[row.kind].label}</Badge>
      ),
    },
    {
      key: 'quantity',
      header: 'Change',
      align: 'right',
      cell: (row) => (
        <span className='tabular font-bold'>
          {row.quantity > 0 ? '+' : ''}
          {qty(row.quantity, item.unit)}
        </span>
      ),
    },
    {
      key: 'balance',
      header: 'Balance',
      align: 'right',
      cell: (row) => <span className='tabular'>{qty(row.balance_after, item.unit)}</span>,
    },
    {
      key: 'when',
      header: 'When',
      hideBelow: 'lg',
      cell: (row) => (
        <span className='grid min-w-0'>
          <span className='tabular text-xs'>{formatDateTime(row.created_at)}</span>
          {row.note && <span className='truncate text-xs text-muted-foreground'>{row.note}</span>}
        </span>
      ),
    },
  ]

  return (
    <div>
      <div className='flex flex-wrap items-center gap-2 border-b px-4 py-3'>
        <FilterSelect
          id='movement-kind-filter'
          label='Filter by type'
          allLabel='All types'
          value={kind}
          options={options(MOVEMENT_KIND)}
          onChange={(value) => {
            setKind(pick(STOCK_MOVEMENT_KINDS, value))
            setPage(1)
          }}
        />
      </div>
      <DataTable
        rows={movements.data?.items ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        loading={movements.isFetching}
        error={movements.isError ? movements.error.message : null}
        onRetry={() => movements.refetch()}
        empty={{
          icon: History,
          title: 'No movements yet',
          description: 'Every change to this item is listed here.',
        }}
        card={(row) => (
          <div className='grid gap-1'>
            <div className='flex items-center justify-between gap-2'>
              <Badge tone={MOVEMENT_KIND[row.kind].tone}>{MOVEMENT_KIND[row.kind].label}</Badge>
              <span className='tabular font-bold'>
                {row.quantity > 0 ? '+' : ''}
                {qty(row.quantity, item.unit)}
              </span>
            </div>
            <span className='text-xs text-muted-foreground'>
              Balance {qty(row.balance_after, item.unit)} · {formatDateTime(row.created_at)}
              {row.note ? ` · ${row.note}` : ''}
            </span>
          </div>
        )}
        pagination={
          movements.data
            ? {
                page,
                limit: LIMIT,
                total: movements.data.total,
                label: 'movements',
                onPageChange: setPage,
              }
            : undefined
        }
      />
    </div>
  )
}
