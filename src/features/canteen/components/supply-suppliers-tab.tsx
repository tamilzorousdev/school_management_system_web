import { useState } from 'react'
import { CircleOff, Truck } from 'lucide-react'
import { EditIcon, PlusIcon, TrashIcon } from '@/components/common/icon'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { DataTable, type Column } from '@/components/common/data-table'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { IconButton } from '@/components/ui/icon-button'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import {
  canteenSupplyApi,
  useSuppliers,
  useSupplyMutation,
  type Supplier,
  type SupplyAccess,
} from '../api-supply'
import type { CanteenStockSearch, CanteenStockSearchPatch } from '../search-stock'
import { SupplierModal } from './supply-supplier-modal'
import { RowActions } from './supply-shared'

const LIMIT = 20
const SORTS = ['name', 'created_at']
const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

export function SuppliersTab({
  search,
  onChange,
  access,
}: {
  search: CanteenStockSearch
  onChange: (patch: CanteenStockSearchPatch) => void
  access: SupplyAccess
}) {
  const page = search.page ?? 1
  const sort = SORTS.includes(search.sort ?? '') ? search.sort : undefined
  const suppliers = useSuppliers({
    page,
    limit: LIMIT,
    search: search.search,
    active: search.active,
    sort,
    order: search.order,
  })
  const [editing, setEditing] = useState<Supplier | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Supplier | null>(null)
  const remove = useSupplyMutation((id: number) => canteenSupplyApi.deleteSupplier(id))
  const filtered = Boolean(search.search || search.active !== undefined)

  useShortcut('app.refresh', () => void suppliers.refetch())

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await remove.mutateAsync(deleting.id)
      alerts.success('Supplier deleted')
    } catch (error) {
      const apiError = toApiError(error)
      alerts.error(
        apiError.code === 'SUPPLIER_IN_USE'
          ? 'This supplier has purchase orders or stock items. Mark it inactive instead.'
          : apiError.message
      )
    }
    setDeleting(null)
  }

  const activeBadge = (supplier: Supplier) => (
    <Badge tone={supplier.active ? 'success' : 'neutral'} dot>
      {supplier.active ? 'Active' : 'Inactive'}
    </Badge>
  )

  const actions = (supplier: Supplier) =>
    access.stock && (
      <RowActions>
        <IconButton
          icon={<EditIcon />}
          aria-label={`Edit ${supplier.name}`}
          tooltip='Edit'
          onClick={() => setEditing(supplier)}
        />
        <IconButton
          icon={<TrashIcon />}
          aria-label={`Delete ${supplier.name}`}
          tooltip='Delete'
          className='text-destructive hover:bg-destructive/10 hover:text-destructive'
          onClick={() => setDeleting(supplier)}
        />
      </RowActions>
    )

  const columns: Column<Supplier>[] = [
    {
      key: 'name',
      header: 'Supplier',
      sortKey: 'name',
      cell: (supplier) => (
        <span className='grid min-w-0'>
          <span className='truncate font-bold'>{supplier.name}</span>
          <span className='truncate text-[11px] text-muted-foreground'>
            {supplier.supplies ?? 'No items listed'}
          </span>
        </span>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      cell: (supplier) => (
        <span className='grid min-w-0'>
          <span className='truncate'>{supplier.contact_person ?? '—'}</span>
          <span className='tabular text-[11px] text-muted-foreground'>
            {supplier.mobile ?? '—'}
          </span>
        </span>
      ),
    },
    {
      key: 'gstin',
      header: 'GSTIN',
      hideBelow: 'lg',
      cell: (supplier) => <span className='font-mono text-xs'>{supplier.gstin ?? '—'}</span>,
    },
    { key: 'status', header: 'Status', cell: activeBadge },
    { key: 'actions', header: '', align: 'right', cell: actions },
  ]

  return (
    <Card className='overflow-hidden'>
      <ListToolbar
        summary={suppliers.data ? `${suppliers.data.total} suppliers` : ''}
        onClear={filtered ? () => onChange({ search: undefined, active: undefined }) : undefined}
      >
        <SearchBox
          value={search.search ?? ''}
          onChange={(value) => onChange({ search: value || undefined })}
          placeholder='Name, contact or mobile'
          label='Search suppliers'
        />
        <FilterSelect
          id='supplier-active-filter'
          label='Filter by status'
          allLabel='All suppliers'
          value={search.active === undefined ? undefined : String(search.active)}
          options={ACTIVE_OPTIONS}
          onChange={(value) =>
            onChange({ active: value === undefined ? undefined : value === 'true' })
          }
        />
        {access.stock && (
          <Button size='sm' onClick={() => setEditing('new')}>
            <PlusIcon />
            Add supplier
          </Button>
        )}
      </ListToolbar>
      <DataTable
        rows={suppliers.data?.items ?? []}
        columns={columns}
        rowKey={(supplier) => supplier.id}
        loading={suppliers.isFetching}
        error={suppliers.isError ? suppliers.error.message : null}
        onRetry={() => suppliers.refetch()}
        sort={{ sort: sort ?? 'name', order: search.order ?? 'asc' }}
        onSortChange={(next) => onChange({ sort: next.sort, order: next.order })}
        empty={{
          icon: filtered ? CircleOff : Truck,
          title: filtered ? 'No suppliers match' : 'No suppliers yet',
          description: filtered
            ? 'Try another search or clear the filters.'
            : 'Add the vendors you buy stock from.',
          action: !filtered && access.stock && (
            <Button onClick={() => setEditing('new')}>
              <PlusIcon />
              Add supplier
            </Button>
          ),
        }}
        card={(supplier) => (
          <div className='grid gap-1.5'>
            <div className='flex items-start justify-between gap-2'>
              <span className='grid min-w-0'>
                <span className='truncate font-bold'>{supplier.name}</span>
                <span className='tabular text-xs text-muted-foreground'>
                  {supplier.contact_person ? `${supplier.contact_person} · ` : ''}
                  {supplier.mobile ?? '—'}
                </span>
              </span>
              {activeBadge(supplier)}
            </div>
            {actions(supplier)}
          </div>
        )}
        pagination={
          suppliers.data
            ? {
                page,
                limit: LIMIT,
                total: suppliers.data.total,
                label: 'suppliers',
                onPageChange: (next) => onChange({ page: next }),
              }
            : undefined
        }
      />
      <SupplierModal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        supplier={editing === 'new' ? null : editing}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title='Delete supplier'
        description={`Delete ${deleting?.name ?? 'this supplier'}? A supplier with purchase orders cannot be deleted.`}
        confirmText='Delete'
        destructive
        loading={remove.isPending}
        onConfirm={() => void confirmDelete()}
      />
    </Card>
  )
}
