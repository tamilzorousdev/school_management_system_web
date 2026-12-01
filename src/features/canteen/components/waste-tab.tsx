import { useState } from 'react'
import { CalendarDays, CircleOff, IndianRupee, Plus, Salad, Trash2, Trophy } from 'lucide-react'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { DataTable, type Column } from '@/components/common/data-table'
import { DatePicker } from '@/components/common/date-picker'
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
  useSupplyMutation,
  useWaste,
  useWasteSummary,
  WASTE_REASONS,
  type SupplyAccess,
  type WasteEntry,
} from '../api-supply'
import { money, options, pick, qty, WASTE_REASON } from '../labels-supply'
import type { CanteenStockSearch, CanteenStockSearchPatch } from '../search-stock'
import { RowActions } from './supply-shared'
import { WasteModal } from './waste-modal'

const LIMIT = 20
const SORTS = ['waste_date', 'cost', 'quantity', 'created_at'] as const

export function WasteTab({
  search,
  onChange,
  access,
}: {
  search: CanteenStockSearch
  onChange: (patch: CanteenStockSearchPatch) => void
  access: SupplyAccess
}) {
  const page = search.page ?? 1
  const reason = pick(WASTE_REASONS, search.reason)
  const sort = pick(SORTS, search.sort)
  const waste = useWaste({
    page,
    limit: LIMIT,
    search: search.search,
    reason,
    from: search.from,
    to: search.to,
    sort,
    order: search.order,
  })
  const summary = useWasteSummary(search.from, search.to)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<WasteEntry | null>(null)
  const remove = useSupplyMutation((id: number) => canteenSupplyApi.deleteWaste(id))
  const filtered = Boolean(search.search || reason || search.from || search.to)
  const data = summary.data
  const top = data?.top_items[0]

  useShortcut('app.refresh', () => void waste.refetch())

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await remove.mutateAsync(deleting.id)
      alerts.success('Waste entry deleted')
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
    setDeleting(null)
  }

  const actions = (entry: WasteEntry) =>
    access.stock && (
      <RowActions>
        <IconButton
          icon={<Trash2 />}
          aria-label={`Delete waste of ${entry.item_name}`}
          tooltip='Delete'
          onClick={() => setDeleting(entry)}
        />
      </RowActions>
    )

  const columns: Column<WasteEntry>[] = [
    {
      key: 'item',
      header: 'Item',
      cell: (entry) => (
        <span className='grid min-w-0'>
          <span className='truncate font-bold'>{entry.item_name}</span>
          <span className='truncate text-[11px] text-muted-foreground'>{entry.note ?? '—'}</span>
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      sortKey: 'waste_date',
      cell: (entry) => <span className='tabular'>{formatDate(entry.waste_date)}</span>,
    },
    {
      key: 'quantity',
      header: 'Quantity',
      sortKey: 'quantity',
      hideBelow: 'lg',
      cell: (entry) => <span className='tabular'>{qty(entry.quantity, entry.unit)}</span>,
    },
    {
      key: 'reason',
      header: 'Reason',
      cell: (entry) => <Badge tone='warning'>{WASTE_REASON[entry.reason]}</Badge>,
    },
    {
      key: 'cost',
      header: 'Cost',
      sortKey: 'cost',
      align: 'right',
      cell: (entry) => <span className='tabular font-bold'>{money(entry.cost)}</span>,
    },
    { key: 'actions', header: '', align: 'right', cell: actions },
  ]

  return (
    <div className='grid gap-4'>
      <InsightCards
        loading={summary.isPending}
        items={[
          {
            key: 'cost',
            label: 'Wasted',
            value: money(data?.total_cost ?? 0),
            icon: IndianRupee,
            tone: 'danger',
            hint: data ? `${formatDate(data.from)} to ${formatDate(data.to)}` : undefined,
          },
          {
            key: 'entries',
            label: 'Entries',
            value: data?.entries ?? 0,
            icon: Salad,
            tone: 'warning',
          },
          {
            key: 'days',
            label: 'Days with waste',
            value: data?.by_day.length ?? 0,
            icon: CalendarDays,
            tone: 'info',
          },
          {
            key: 'top',
            label: 'Most wasted',
            value: top ? top.item_name : '—',
            icon: Trophy,
            tone: 'primary',
            hint: top ? money(top.cost) : undefined,
          },
        ]}
      />
      <InsightCards
        loading={summary.isPending}
        items={WASTE_REASONS.map((value) => {
          const row = data?.by_reason.find((item) => item.reason === value)
          return {
            key: value,
            label: WASTE_REASON[value],
            value: money(row?.cost ?? 0),
            icon: Trash2,
            tone: 'neutral' as const,
            hint: `${row?.entries ?? 0} entries`,
            active: reason === value,
            onClick: () => onChange({ reason: reason === value ? undefined : value }),
          }
        })}
      />
      <Card className='overflow-hidden'>
        <ListToolbar
          summary={waste.data ? `${waste.data.total} entries` : ''}
          onClear={
            filtered
              ? () =>
                  onChange({ search: undefined, reason: undefined, from: undefined, to: undefined })
              : undefined
          }
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => onChange({ search: value || undefined })}
            placeholder='Item or note'
            label='Search waste'
          />
          <FilterSelect
            id='waste-reason-filter'
            label='Filter by reason'
            allLabel='All reasons'
            value={reason}
            options={options(WASTE_REASON)}
            onChange={(value) => onChange({ reason: pick(WASTE_REASONS, value) })}
          />
          <DatePicker
            id='waste-from'
            size='sm'
            value={search.from ?? ''}
            max={search.to}
            placeholder='From'
            clearable
            className='w-36'
            onChange={(value: string) => onChange({ from: value || undefined })}
          />
          <DatePicker
            id='waste-to'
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
              Record waste
            </Button>
          )}
        </ListToolbar>
        <DataTable
          rows={waste.data?.items ?? []}
          columns={columns}
          rowKey={(entry) => entry.id}
          loading={waste.isFetching}
          error={waste.isError ? waste.error.message : null}
          onRetry={() => waste.refetch()}
          sort={{ sort: sort ?? 'waste_date', order: search.order ?? 'desc' }}
          onSortChange={(next) => onChange({ sort: next.sort, order: next.order })}
          empty={{
            icon: filtered ? CircleOff : Salad,
            title: filtered ? 'No waste entries match' : 'No waste recorded',
            description: filtered
              ? 'Try another search or clear the filters.'
              : 'Record leftovers, expired and spoiled food to see where money is lost.',
            action: !filtered && access.stock && (
              <Button onClick={() => setCreating(true)}>
                <Plus />
                Record waste
              </Button>
            ),
          }}
          card={(entry) => (
            <div className='grid gap-1.5'>
              <div className='flex items-start justify-between gap-2'>
                <span className='grid min-w-0'>
                  <span className='truncate font-bold'>{entry.item_name}</span>
                  <span className='tabular text-xs text-muted-foreground'>
                    {formatDate(entry.waste_date)} · {qty(entry.quantity, entry.unit)}
                  </span>
                </span>
                <span className='tabular font-bold'>{money(entry.cost)}</span>
              </div>
              <div className='flex items-center justify-between gap-2'>
                <Badge tone='warning'>{WASTE_REASON[entry.reason]}</Badge>
                {actions(entry)}
              </div>
            </div>
          )}
          pagination={
            waste.data
              ? {
                  page,
                  limit: LIMIT,
                  total: waste.data.total,
                  label: 'entries',
                  onPageChange: (next) => onChange({ page: next }),
                }
              : undefined
          }
        />
      </Card>
      <WasteModal open={creating} onOpenChange={setCreating} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title='Delete waste entry'
        description={`Delete the waste entry for ${deleting?.item_name ?? 'this item'}?`}
        confirmText='Delete'
        destructive
        loading={remove.isPending}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  )
}
