import { useState } from 'react'
import { CircleOff, UtensilsCrossed } from 'lucide-react'
import { EditIcon, PlusIcon, TrashIcon } from '@/components/common/icon'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { DataTable, type Column } from '@/components/common/data-table'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { alerts } from '@/lib/alerts'
import {
  canteenMenuApi,
  useCanteenMenuMutation,
  useMeals,
  type Meal,
  type MealKind,
} from '../api-menu'
import { KIND_LABEL, money, optionList } from '../labels-menu'
import type { CanteenMenuSearch, CanteenMenuSearchPatch } from '../search-menu'
import { MenuMealModal } from './menu-meal-modal'

const LIMIT = 20

const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

const itemsText = (meal: Meal) =>
  meal.items.map((line) => `${line.quantity} × ${line.name}`).join(', ')

export function MenuMealsTab({
  search,
  onChange,
  canManage,
}: {
  search: CanteenMenuSearch
  onChange: (patch: CanteenMenuSearchPatch) => void
  canManage: boolean
}) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Meal | null>(null)
  const [deleting, setDeleting] = useState<Meal | null>(null)

  const meals = useMeals({
    page: search.page,
    limit: LIMIT,
    search: search.search,
    sort: search.sort,
    order: search.order,
    kind: search.kind,
    active: search.active,
  })
  const remove = useCanteenMenuMutation(canteenMenuApi.deleteMeal)
  const rows = meals.data?.items ?? []
  const filtered = Boolean(search.search || search.kind || search.active !== undefined)

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (row: Meal) => {
    if (!canManage) return
    setEditing(row)
    setFormOpen(true)
  }

  const saving = (row: Meal) =>
    row.saving > 0 ? (
      <Badge tone='success'>Saves {money(row.saving)}</Badge>
    ) : (
      <span className='text-xs text-muted-foreground'>No saving</span>
    )

  const actions = (row: Meal) =>
    canManage && (
      <div className='flex justify-end gap-1'>
        <Button
          size='icon-sm'
          variant='outline'
          aria-label={`Edit ${row.name}`}
          title='Edit'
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
          title='Delete'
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

  const columns: Column<Meal>[] = [
    {
      key: 'name',
      header: 'MEAL',
      sortKey: 'name',
      cell: (row) => (
        <div className='grid min-w-0'>
          <span className='flex items-center gap-2'>
            <span className='truncate text-sm font-semibold'>{row.name}</span>
            {!row.active && <Badge tone='neutral'>Inactive</Badge>}
          </span>
          <span className='truncate text-xs text-muted-foreground'>{itemsText(row)}</span>
        </div>
      ),
    },
    {
      key: 'kind',
      header: 'KIND',
      cell: (row) => (
        <Badge tone={row.kind === 'combo' ? 'info' : 'neutral'}>{KIND_LABEL[row.kind]}</Badge>
      ),
    },
    {
      key: 'price',
      header: 'PRICE',
      sortKey: 'price',
      cell: (row) => <span className='tabular text-sm font-medium'>{money(row.price)}</span>,
    },
    {
      key: 'item_total',
      header: 'ITEMS TOTAL',
      hideBelow: 'lg',
      cell: (row) => <span className='tabular text-sm'>{money(row.item_total)}</span>,
    },
    { key: 'saving', header: 'SAVING', cell: saving },
    { key: 'action', header: 'ACTION', align: 'right', cell: actions },
  ]

  return (
    <>
      <Card className='overflow-hidden'>
        <ListToolbar
          summary={meals.data ? `${meals.data.total} meals and combos` : ''}
          onClear={
            filtered
              ? () => onChange({ search: undefined, kind: undefined, active: undefined, page: 1 })
              : undefined
          }
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => onChange({ search: value || undefined })}
            placeholder='Search meals and combos'
            label='Search meals and combos'
          />
          <FilterSelect
            id='meal-kind-filter'
            label='Filter by kind'
            allLabel='Meals and combos'
            value={search.kind}
            options={optionList(KIND_LABEL)}
            onChange={(value) => onChange({ kind: value as MealKind | undefined })}
          />
          <FilterSelect
            id='meal-active-filter'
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
              Add meal or combo
            </Button>
          )}
        </ListToolbar>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          loading={meals.isFetching}
          error={meals.isError ? meals.error.message : null}
          onRetry={() => meals.refetch()}
          onRowClick={canManage ? openEdit : undefined}
          sort={{ sort: search.sort ?? 'name', order: search.order ?? 'asc' }}
          onSortChange={(next) => onChange(next as CanteenMenuSearchPatch)}
          empty={{
            icon: filtered ? CircleOff : UtensilsCrossed,
            title: filtered ? 'No meals match these filters' : 'No meals or combos yet',
            description: filtered
              ? 'Try another name or clear the filters.'
              : 'Bundle food items into a meal or combo at one price.',
            action: !filtered && canManage && (
              <Button variant='primary' onClick={openCreate}>
                <PlusIcon />
                Add meal or combo
              </Button>
            ),
          }}
          card={(row) => (
            <div className='grid gap-2 p-3'>
              <div className='flex items-start justify-between gap-2'>
                <div className='grid min-w-0'>
                  <span className='truncate text-sm font-semibold'>{row.name}</span>
                  <span className='text-xs text-muted-foreground'>{itemsText(row)}</span>
                </div>
                <Badge tone={row.kind === 'combo' ? 'info' : 'neutral'}>
                  {KIND_LABEL[row.kind]}
                </Badge>
              </div>
              <div className='flex items-center justify-between gap-2'>
                <span className='flex items-center gap-2'>
                  <span className='tabular text-sm font-semibold'>{money(row.price)}</span>
                  {saving(row)}
                </span>
                {actions(row)}
              </div>
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: meals.data?.total ?? 0,
            label: 'meals',
            onPageChange: (page) => onChange({ page }),
          }}
        />
      </Card>
      <MenuMealModal open={formOpen} onOpenChange={setFormOpen} item={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'meal'}?`}
        description='It leaves the menu. Past orders keep it.'
        confirmText='Delete'
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          if (!deleting) return
          try {
            await remove.mutateAsync(deleting.id)
            alerts.success('Meal deleted')
          } catch (error) {
            alerts.error(error instanceof Error ? error.message : 'Could not delete the meal')
          }
          setDeleting(null)
        }}
      />
    </>
  )
}
