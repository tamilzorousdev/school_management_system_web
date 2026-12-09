import { useState } from 'react'
import {
  Ban,
  CircleOff,
  CookingPot,
  Leaf,
  Soup,
  UtensilsCrossed,
  Drumstick,
} from 'lucide-react'
import { EditIcon, PlusIcon, TrashIcon } from '@/components/common/icon'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { DataTable, type Column } from '@/components/common/data-table'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { alerts } from '@/lib/alerts'
import {
  canteenMenuApi,
  useCanteenMenuMutation,
  useCategoryOptions,
  useFoodItemInsights,
  useFoodItems,
  type FoodItem,
} from '../api-menu'
import { money } from '../labels-menu'
import type { CanteenMenuSearch, CanteenMenuSearchPatch } from '../search-menu'
import { MenuItemModal } from './menu-item-modal'
import { MenuRecipeModal } from './menu-recipe-modal'

const LIMIT = 20

const FLAG_OPTIONS = {
  is_veg: [
    { value: 'true', label: 'Vegetarian' },
    { value: 'false', label: 'Non-vegetarian' },
  ],
  available: [
    { value: 'true', label: 'Available' },
    { value: 'false', label: 'Sold out' },
  ],
  active: [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
  ],
}

const flagValue = (value: boolean | undefined) => (value === undefined ? undefined : String(value))
const parseFlag = (value: string | undefined) =>
  value === undefined ? undefined : value === 'true'

export function MenuItemsTab({
  search,
  onChange,
  canManage,
}: {
  search: CanteenMenuSearch
  onChange: (patch: CanteenMenuSearchPatch) => void
  canManage: boolean
}) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FoodItem | null>(null)
  const [recipeFor, setRecipeFor] = useState<FoodItem | null>(null)
  const [recipeOpen, setRecipeOpen] = useState(false)
  const [deleting, setDeleting] = useState<FoodItem | null>(null)

  const items = useFoodItems({
    page: search.page,
    limit: LIMIT,
    search: search.search,
    sort: search.sort,
    order: search.order,
    category_id: search.category_id,
    is_veg: search.is_veg,
    available: search.available,
    active: search.active,
  })
  const insights = useFoodItemInsights()
  const categories = useCategoryOptions()
  const remove = useCanteenMenuMutation(canteenMenuApi.deleteItem)
  const toggle = useCanteenMenuMutation(({ id, available }: { id: number; available: boolean }) =>
    canteenMenuApi.setAvailability(id, available)
  )
  const rows = items.data?.items ?? []

  const filtered = Boolean(
    search.search ||
    search.category_id ||
    search.is_veg !== undefined ||
    search.available !== undefined ||
    search.active !== undefined
  )

  const clearFilters = {
    search: undefined,
    category_id: undefined,
    is_veg: undefined,
    available: undefined,
    active: undefined,
    page: 1,
  }

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (row: FoodItem) => {
    if (!canManage) return
    setEditing(row)
    setFormOpen(true)
  }
  const openRecipe = (row: FoodItem) => {
    setRecipeFor(row)
    setRecipeOpen(true)
  }

  const flip = async (row: FoodItem, available: boolean) => {
    try {
      await toggle.mutateAsync({ id: row.id, available })
      alerts.success(available ? `${row.name} is available` : `${row.name} marked sold out`)
    } catch (error) {
      alerts.error(error instanceof Error ? error.message : 'Could not change availability')
    }
  }

  const only = (patch: CanteenMenuSearchPatch, active: boolean) =>
    onChange(
      active
        ? Object.fromEntries(Object.keys(patch).map((key) => [key, undefined]))
        : { ...clearFilters, ...patch }
    )

  const data = insights.data
  const cards: Insight[] = [
    {
      key: 'total',
      label: 'All items',
      value: data?.total ?? 0,
      hint: `${data?.active ?? 0} active`,
      icon: UtensilsCrossed,
      tone: 'primary',
      active: !filtered,
      onClick: () => onChange(clearFilters),
    },
    {
      key: 'veg',
      label: 'Vegetarian',
      value: data?.veg ?? 0,
      icon: Leaf,
      tone: 'success',
      active: search.is_veg === true,
      onClick: () => only({ is_veg: true }, search.is_veg === true),
    },
    {
      key: 'non_veg',
      label: 'Non-vegetarian',
      value: data?.non_veg ?? 0,
      icon: Drumstick,
      tone: 'warning',
      active: search.is_veg === false,
      onClick: () => only({ is_veg: false }, search.is_veg === false),
    },
    {
      key: 'unavailable',
      label: 'Sold out',
      value: data?.unavailable ?? 0,
      hint: 'Switched off for now',
      icon: Ban,
      tone: 'danger',
      active: search.available === false,
      onClick: () => only({ available: false }, search.available === false),
    },
  ]

  const availability = (row: FoodItem) => (
    <Switch
      checked={row.available}
      disabled={!canManage || toggle.isPending}
      aria-label={`${row.name} available`}
      onClick={(event) => event.stopPropagation()}
      onCheckedChange={(next) => void flip(row, next)}
    />
  )

  const vegBadge = (row: FoodItem) =>
    row.is_veg ? <Badge tone='success'>Veg</Badge> : <Badge tone='danger'>Non-veg</Badge>

  const actions = (row: FoodItem) => (
    <div className='flex justify-end gap-1'>
      <Button
        size='icon-sm'
        variant='outline'
        aria-label={`Recipe for ${row.name}`}
        title='Recipe'
        onClick={(event) => {
          event.stopPropagation()
          openRecipe(row)
        }}
      >
        <CookingPot />
      </Button>
      {canManage && (
        <>
          <Button
            size='icon-sm'
            variant='outline'
            aria-label={`Edit ${row.name}`}
            title='Edit item'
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
            title='Delete item'
            className='text-destructive hover:bg-destructive/10 hover:text-destructive'
            onClick={(event) => {
              event.stopPropagation()
              setDeleting(row)
            }}
          >
            <TrashIcon />
          </Button>
        </>
      )}
    </div>
  )

  const columns: Column<FoodItem>[] = [
    {
      key: 'name',
      header: 'ITEM',
      sortKey: 'name',
      cell: (row) => (
        <div className='grid min-w-0'>
          <span className='flex items-center gap-2'>
            <span className='truncate text-sm font-semibold'>{row.name}</span>
            {!row.active && <Badge tone='neutral'>Inactive</Badge>}
          </span>
          <span className='truncate text-xs text-muted-foreground'>
            {row.code ? `${row.code} · ` : ''}
            {row.category_name}
          </span>
        </div>
      ),
    },
    { key: 'type', header: 'TYPE', cell: vegBadge },
    {
      key: 'price',
      header: 'PRICE',
      sortKey: 'price',
      cell: (row) => <span className='tabular text-sm font-medium'>{money(row.price)}</span>,
    },
    {
      key: 'prep',
      header: 'PREP',
      hideBelow: 'lg',
      cell: (row) => <span className='tabular text-sm'>{row.prep_minutes} min</span>,
    },
    { key: 'available', header: 'AVAILABLE', cell: availability },
    { key: 'action', header: 'ACTION', align: 'right', cell: actions },
  ]

  return (
    <>
      <InsightCards items={cards} loading={insights.isPending} />
      <Card className='overflow-hidden'>
        <ListToolbar
          summary={items.data ? `${items.data.total} items` : ''}
          onClear={filtered ? () => onChange(clearFilters) : undefined}
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => onChange({ search: value || undefined })}
            placeholder='Search name or code'
            label='Search food items'
          />
          <FilterSelect
            id='item-category-filter'
            label='Filter by category'
            allLabel='All categories'
            value={search.category_id ? String(search.category_id) : undefined}
            options={(categories.data?.items ?? []).map((row) => ({
              value: String(row.id),
              label: row.name,
              hint: String(row.item_count),
            }))}
            onChange={(value) => onChange({ category_id: value ? Number(value) : undefined })}
          />
          <FilterSelect
            id='item-veg-filter'
            label='Filter by type'
            allLabel='Veg and non-veg'
            value={flagValue(search.is_veg)}
            options={FLAG_OPTIONS.is_veg}
            onChange={(value) => onChange({ is_veg: parseFlag(value) })}
          />
          <FilterSelect
            id='item-available-filter'
            label='Filter by availability'
            allLabel='Any availability'
            value={flagValue(search.available)}
            options={FLAG_OPTIONS.available}
            onChange={(value) => onChange({ available: parseFlag(value) })}
          />
          <FilterSelect
            id='item-active-filter'
            label='Filter by status'
            allLabel='All statuses'
            value={flagValue(search.active)}
            options={FLAG_OPTIONS.active}
            onChange={(value) => onChange({ active: parseFlag(value) })}
          />
          {canManage && (
            <Button variant='primary' className='sm:ml-auto' onClick={openCreate}>
              <PlusIcon />
              Add item
            </Button>
          )}
        </ListToolbar>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          loading={items.isFetching}
          error={items.isError ? items.error.message : null}
          onRetry={() => items.refetch()}
          onRowClick={canManage ? openEdit : undefined}
          sort={{ sort: search.sort ?? 'name', order: search.order ?? 'asc' }}
          onSortChange={(next) => onChange(next as CanteenMenuSearchPatch)}
          empty={{
            icon: filtered ? CircleOff : Soup,
            title: filtered ? 'No items match these filters' : 'No food items yet',
            description: filtered
              ? 'Try another name or clear the filters.'
              : 'Add a category, then add the food items you serve.',
            action: !filtered && canManage && (
              <Button variant='primary' onClick={openCreate}>
                <PlusIcon />
                Add item
              </Button>
            ),
          }}
          card={(row) => (
            <div className='grid gap-2 p-3'>
              <div className='flex items-start justify-between gap-2'>
                <div className='grid min-w-0'>
                  <span className='truncate text-sm font-semibold'>{row.name}</span>
                  <span className='truncate text-xs text-muted-foreground'>
                    {row.category_name} · {money(row.price)}
                  </span>
                </div>
                {vegBadge(row)}
              </div>
              <div className='flex items-center justify-between gap-2'>
                <span className='flex items-center gap-2 text-xs text-muted-foreground'>
                  {availability(row)}
                  {row.available ? 'Available' : 'Sold out'}
                </span>
                {actions(row)}
              </div>
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: items.data?.total ?? 0,
            label: 'items',
            onPageChange: (page) => onChange({ page }),
          }}
        />
      </Card>
      <MenuItemModal open={formOpen} onOpenChange={setFormOpen} item={editing} />
      <MenuRecipeModal open={recipeOpen} onOpenChange={setRecipeOpen} item={recipeFor} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'item'}?`}
        description='It leaves the menu and combos. Past orders keep it.'
        confirmText='Delete item'
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          if (!deleting) return
          try {
            await remove.mutateAsync(deleting.id)
            alerts.success('Food item deleted')
          } catch (error) {
            alerts.error(error instanceof Error ? error.message : 'Could not delete the item')
          }
          setDeleting(null)
        }}
      />
    </>
  )
}
