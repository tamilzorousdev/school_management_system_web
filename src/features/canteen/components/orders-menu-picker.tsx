import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { EmptyState } from '@/components/common/display'
import { SegmentedControl } from '@/components/common/segmented-control'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { cn } from '@/lib/utils'
import { useSalesMenuItems, useSalesMenuMeals } from '../api-sales'
import { changeCart, money, type CartLine } from '../labels-sales'

function Stepper({
  quantity,
  onChange,
  label,
}: {
  quantity: number
  onChange: (delta: number) => void
  label: string
}) {
  return (
    <div className='flex shrink-0 items-center gap-1'>
      {quantity > 0 && (
        <>
          <Button
            type='button'
            variant='outline'
            size='icon-sm'
            aria-label={`Remove one ${label}`}
            onClick={() => onChange(-1)}
          >
            <Minus />
          </Button>
          <span className='tabular w-6 text-center text-sm font-bold'>{quantity}</span>
        </>
      )}
      <Button
        type='button'
        variant={quantity > 0 ? 'outline' : 'tertiary'}
        size='icon-sm'
        aria-label={`Add one ${label}`}
        onClick={() => onChange(1)}
      >
        <Plus />
      </Button>
    </div>
  )
}

const VIEWS = [
  { value: 'items', label: 'Items' },
  { value: 'meals', label: 'Meals and combos' },
]

export function OrdersMenuPicker({
  lines,
  onChange,
}: {
  lines: CartLine[]
  onChange: (lines: CartLine[]) => void
}) {
  const [view, setView] = useState<'items' | 'meals'>('items')
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 250) || undefined
  const items = useSalesMenuItems({ search, limit: 100 }, view === 'items')
  const meals = useSalesMenuMeals({ search, limit: 100 }, view === 'meals')
  const quantityOf = (key: string) => lines.find((line) => line.key === key)?.quantity ?? 0

  const rows =
    view === 'items'
      ? (items.data?.items ?? []).map((item) => ({
          key: `item:${item.id}`,
          kind: 'item' as const,
          id: item.id,
          name: item.name,
          price: item.price,
          hint: item.category_name,
          veg: item.is_veg,
        }))
      : (meals.data?.items ?? []).map((meal) => ({
          key: `meal:${meal.id}`,
          kind: 'meal' as const,
          id: meal.id,
          name: meal.name,
          price: meal.price,
          hint: meal.saving > 0 ? `Saves ${money(meal.saving)}` : 'Combo',
          veg: null,
        }))
  const pending = view === 'items' ? items.isPending : meals.isPending

  return (
    <div className='grid min-w-0 content-start gap-3'>
      <div className='flex flex-wrap items-center gap-2'>
        <SegmentedControl
          label='Menu view'
          value={view}
          options={VIEWS}
          onChange={(next) => setView(next as 'items' | 'meals')}
        />
        <Input
          type='search'
          aria-label='Search the menu'
          placeholder='Search the menu'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className='min-w-0 flex-1'
        />
      </div>
      <div className='max-h-80 overflow-y-auto rounded-lg border'>
        {rows.length === 0 ? (
          <EmptyState
            icon={Plus}
            title={pending ? 'Loading the menu' : 'Nothing available'}
            description={pending ? undefined : 'Items sold out or switched off are hidden here.'}
            className='border-0'
          />
        ) : (
          <ul className='divide-y'>
            {rows.map((row) => (
              <li key={row.key} className='flex items-center gap-3 px-3 py-2'>
                {row.veg !== null && (
                  <span
                    aria-label={row.veg ? 'Veg' : 'Non-veg'}
                    className={cn(
                      'size-2.5 shrink-0 rounded-full',
                      row.veg ? 'bg-success' : 'bg-destructive'
                    )}
                  />
                )}
                <div className='grid min-w-0 flex-1'>
                  <span className='truncate text-sm font-semibold'>{row.name}</span>
                  <span className='truncate text-xs text-muted-foreground'>{row.hint}</span>
                </div>
                <span className='tabular shrink-0 text-sm font-semibold'>{money(row.price)}</span>
                <Stepper
                  label={row.name}
                  quantity={quantityOf(row.key)}
                  onChange={(delta) =>
                    onChange(
                      changeCart(
                        lines,
                        {
                          key: row.key,
                          kind: row.kind,
                          id: row.id,
                          name: row.name,
                          price: row.price,
                        },
                        delta
                      )
                    )
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
