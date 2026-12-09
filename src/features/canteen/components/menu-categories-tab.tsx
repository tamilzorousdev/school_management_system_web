import { useState } from 'react'
import { CircleOff, Layers } from 'lucide-react'
import { EditIcon, PlusIcon, TrashIcon } from '@/components/common/icon'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { DataTable, type Column } from '@/components/common/data-table'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import {
  canteenMenuApi,
  useCanteenMenuMutation,
  useFoodCategories,
  type FoodCategory,
} from '../api-menu'
import { CATEGORY_IN_USE_CODE } from '../labels-menu'
import type { CanteenMenuSearch, CanteenMenuSearchPatch } from '../search-menu'
import { MenuCategoryModal } from './menu-category-modal'

const LIMIT = 20

const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

export function MenuCategoriesTab({
  search,
  onChange,
  canManage,
}: {
  search: CanteenMenuSearch
  onChange: (patch: CanteenMenuSearchPatch) => void
  canManage: boolean
}) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FoodCategory | null>(null)
  const [deleting, setDeleting] = useState<FoodCategory | null>(null)
  const [blocked, setBlocked] = useState<string | null>(null)

  const categories = useFoodCategories({
    page: search.page,
    limit: LIMIT,
    search: search.search,
    sort: search.sort,
    order: search.order,
    active: search.active,
  })
  const remove = useCanteenMenuMutation(canteenMenuApi.deleteCategory)
  const rows = categories.data?.items ?? []
  const filtered = Boolean(search.search || search.active !== undefined)

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (row: FoodCategory) => {
    if (!canManage) return
    setEditing(row)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await remove.mutateAsync(deleting.id)
      alerts.success('Category deleted')
      setDeleting(null)
    } catch (error) {
      const apiError = toApiError(error)
      setDeleting(null)
      if (apiError.code === CATEGORY_IN_USE_CODE) setBlocked(apiError.message)
      else alerts.error(apiError.message)
    }
  }

  const status = (row: FoodCategory) =>
    row.active ? (
      <Badge tone='success' dot>
        Active
      </Badge>
    ) : (
      <Badge tone='neutral' dot>
        Inactive
      </Badge>
    )

  const actions = (row: FoodCategory) =>
    canManage && (
      <div className='flex justify-end gap-1'>
        <Button
          size='icon-sm'
          variant='outline'
          aria-label={`Edit ${row.name}`}
          title='Edit category'
          onClick={(event) => {
            event.stopPropagation()
            openEdit(row)
          }}
        >
          <EditIcon />
        </Button>
        <Button
          size='icon-sm'
          variant='outline'
          aria-label={`Delete ${row.name}`}
          title='Delete category'
          className='text-destructive hover:bg-destructive/10 hover:text-destructive'
          onClick={(event) => {
            event.stopPropagation()
            setDeleting(row)
          }}
        >
          <TrashIcon />
        </Button>
      </div>
    )

  const columns: Column<FoodCategory>[] = [
    {
      key: 'name',
      header: 'CATEGORY',
      sortKey: 'name',
      cell: (row) => (
        <div className='grid min-w-0'>
          <span className='truncate text-sm font-semibold'>{row.name}</span>
          {row.description && (
            <span className='truncate text-xs text-muted-foreground'>{row.description}</span>
          )}
        </div>
      ),
    },
    {
      key: 'sort_order',
      header: 'ORDER',
      sortKey: 'sort_order',
      cell: (row) => <span className='tabular text-sm'>{row.sort_order}</span>,
    },
    {
      key: 'item_count',
      header: 'ITEMS',
      cell: (row) => <span className='tabular text-sm'>{row.item_count}</span>,
    },
    { key: 'status', header: 'STATUS', cell: status },
    { key: 'action', header: 'ACTION', align: 'right', cell: actions },
  ]

  return (
    <>
      <Card className='overflow-hidden'>
        <ListToolbar
          summary={categories.data ? `${categories.data.total} categories` : ''}
          onClear={
            filtered ? () => onChange({ search: undefined, active: undefined, page: 1 }) : undefined
          }
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => onChange({ search: value || undefined })}
            placeholder='Search categories'
            label='Search categories'
          />
          <FilterSelect
            id='category-active-filter'
            label='Filter by status'
            allLabel='All statuses'
            value={search.active === undefined ? undefined : String(search.active)}
            options={ACTIVE_OPTIONS}
            onChange={(value) =>
              onChange({ active: value === undefined ? undefined : value === 'true' })
            }
          />
          {canManage && (
            <Button variant='primary' className='sm:ml-auto' onClick={openCreate}>
              <PlusIcon />
              Add category
            </Button>
          )}
        </ListToolbar>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          loading={categories.isFetching}
          error={categories.isError ? categories.error.message : null}
          onRetry={() => categories.refetch()}
          onRowClick={canManage ? openEdit : undefined}
          sort={{ sort: search.sort ?? 'sort_order', order: search.order ?? 'asc' }}
          onSortChange={(next) => onChange(next as CanteenMenuSearchPatch)}
          empty={{
            icon: filtered ? CircleOff : Layers,
            title: filtered ? 'No categories match these filters' : 'No categories yet',
            description: filtered
              ? 'Try another name or clear the filters.'
              : 'Add categories such as Snacks, Meals and Beverages before adding food items.',
            action: !filtered && canManage && (
              <Button variant='primary' onClick={openCreate}>
                <PlusIcon />
                Add category
              </Button>
            ),
          }}
          card={(row) => (
            <div className='grid gap-2 p-3'>
              <div className='flex items-start justify-between gap-2'>
                <div className='grid min-w-0'>
                  <span className='truncate text-sm font-semibold'>{row.name}</span>
                  <span className='text-xs text-muted-foreground'>
                    Order {row.sort_order} · {row.item_count} items
                  </span>
                </div>
                {status(row)}
              </div>
              {actions(row)}
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: categories.data?.total ?? 0,
            label: 'categories',
            onPageChange: (page) => onChange({ page }),
          }}
        />
      </Card>
      <MenuCategoryModal open={formOpen} onOpenChange={setFormOpen} item={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'category'}?`}
        description='Only empty categories can be deleted.'
        confirmText='Delete category'
        destructive
        loading={remove.isPending}
        onConfirm={confirmDelete}
      />
      <ConfirmDialog
        open={Boolean(blocked)}
        onOpenChange={(open) => !open && setBlocked(null)}
        title='Category is in use'
        description={`${blocked ?? ''} Move or delete its food items first, or mark the category inactive instead.`}
        confirmText='Got it'
        onConfirm={() => setBlocked(null)}
      />
    </>
  )
}
