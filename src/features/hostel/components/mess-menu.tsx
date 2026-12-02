import { useState } from 'react'
import { CalendarHeart } from 'lucide-react'
import { PlusIcon, RefreshIcon, SaveIcon, TrashIcon } from '@/components/common/icon'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { DataTable, type Column } from '@/components/common/data-table'
import { ErrorState } from '@/components/common/display'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useHostelMutation } from '../api'
import {
  careApi,
  useMessMenu,
  useMessOverrides,
  type Meal,
  type MessMenuEntryInput,
  type MessOverride,
  type MessWeek,
} from '../api-care'
import { InfoNote } from './leave-form-parts'
import { shiftDate, todayIso } from './leave-helpers'
import { DAY_NAMES, MEAL, MEALS, WEEK_ORDER } from './mess-helpers'
import { MessOverrideModal } from './mess-override-modal'

type Cell = { items: string; non_veg_items: string }
type Draft = Record<string, Cell>

const cellKey = (day: number, meal: Meal) => `${day}-${meal}`

function draftFrom(week: MessWeek, own: 'hostel_week' | 'school_week'): Draft {
  const draft: Draft = {}
  week.days.forEach((day) =>
    day.meals.forEach((meal) => {
      draft[cellKey(day.day_of_week, meal.meal)] =
        meal.source === own
          ? { items: meal.items ?? '', non_veg_items: meal.non_veg_items ?? '' }
          : { items: '', non_veg_items: '' }
    })
  )
  return draft
}

export function MessMenuEditor({ hostelId, canEdit }: { hostelId?: number; canEdit: boolean }) {
  const week = useMessMenu(hostelId)
  if (week.isError && !week.data) {
    return (
      <Card>
        <ErrorState message={week.error.message} onRetry={() => week.refetch()} />
      </Card>
    )
  }
  if (!week.data) {
    return (
      <div className='grid gap-3'>
        <Skeleton className='h-40' />
        <Skeleton className='h-40' />
      </div>
    )
  }
  return (
    <MenuGrid key={hostelId ?? 'school'} week={week.data} hostelId={hostelId} canEdit={canEdit} />
  )
}

function MenuGrid({
  week,
  hostelId,
  canEdit,
}: {
  week: MessWeek
  hostelId?: number
  canEdit: boolean
}) {
  const scoped = Boolean(hostelId)
  const own = scoped ? 'hostel_week' : 'school_week'
  const [selectedDay, setSelectedDay] = useState<number>(WEEK_ORDER[0])
  const [initial, setInitial] = useState(() => draftFrom(week, own))
  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useHostelMutation(careApi.saveMenu)

  const dirty = Object.keys(draft).some(
    (key) =>
      draft[key].items !== initial[key]?.items ||
      draft[key].non_veg_items !== initial[key]?.non_veg_items
  )

  const dayDirty = (day: number) =>
    MEALS.some((meal) => {
      const key = cellKey(day, meal)
      return (
        draft[key]?.items !== initial[key]?.items ||
        draft[key]?.non_veg_items !== initial[key]?.non_veg_items
      )
    })

  const dayHasItems = (day: number) =>
    MEALS.some((meal) => {
      const key = cellKey(day, meal)
      return Boolean(draft[key]?.items.trim())
    })

  const update = (key: string, patch: Partial<Cell>) => {
    setDraft((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const submit = async () => {
    const found: Record<string, string> = {}
    const entries: MessMenuEntryInput[] = []
    WEEK_ORDER.forEach((day) =>
      MEALS.forEach((meal) => {
        const key = cellKey(day, meal)
        const cell = draft[key] ?? { items: '', non_veg_items: '' }
        const items = cell.items.trim()
        const nonVeg = cell.non_veg_items.trim()
        if (!items && nonVeg) found[key] = 'Add the main items first'
        if (items) entries.push({ day_of_week: day, meal, items, non_veg_items: nonVeg || null })
      })
    )
    if (Object.values(found).some(Boolean)) {
      setErrors(found)
      const firstErrorDay = WEEK_ORDER.find((day) =>
        MEALS.some((meal) => Boolean(found[cellKey(day, meal)]))
      )
      if (firstErrorDay !== undefined) setSelectedDay(firstErrorDay)
      return
    }
    try {
      const saved = await save.mutateAsync({ hostel_id: hostelId, entries })
      const next = draftFrom(saved, own)
      setInitial(next)
      setDraft(next)
      alerts.success('Menu saved', {
        description: scoped
          ? 'Meals left empty use the school menu.'
          : 'Hostels without their own menu use this one.',
      })
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
  }

  const inherited = (day: number, meal: Meal) =>
    week.days.find((item) => item.day_of_week === day)?.meals.find((item) => item.meal === meal)

  return (
    <div className='grid gap-4'>
      <InfoNote>
        {scoped
          ? 'This hostel’s own menu. A meal left empty uses the school menu (shown in grey). Saving replaces this hostel’s whole week.'
          : 'The school menu, used by every hostel that has no menu of its own. Saving replaces the whole week.'}
      </InfoNote>

      <div className='rounded-xl border bg-muted/40 p-1'>
        <div className='grid grid-cols-4 gap-1 sm:grid-cols-7'>
          {WEEK_ORDER.map((day) => {
            const active = day === selectedDay
            const hasChanges = dayDirty(day)
            const hasItems = dayHasItems(day)
            const hasErr = MEALS.some((meal) => Boolean(errors[cellKey(day, meal)]))
            return (
              <button
                key={day}
                type='button'
                aria-pressed={active}
                onClick={() => setSelectedDay(day)}
                className={cn(
                  'inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                  active
                    ? 'bg-background text-primary shadow-xs ring-1 ring-border/60'
                    : 'text-muted-foreground hover:bg-background/60 hover:text-foreground'
                )}
              >
                <span className='truncate'>{DAY_NAMES[day]}</span>
                {hasErr ? (
                  <span className='size-1.5 shrink-0 rounded-full bg-destructive' />
                ) : hasChanges ? (
                  <span className='size-1.5 shrink-0 rounded-full bg-warning' />
                ) : hasItems ? (
                  <span className='size-1.5 shrink-0 rounded-full bg-primary/60' />
                ) : null}
              </button>
            )
          })}
        </div>
      </div>

      <div className='grid gap-4 sm:grid-cols-2'>
        {MEALS.map((meal) => {
          const key = cellKey(selectedDay, meal)
          const cell = draft[key] ?? { items: '', non_veg_items: '' }
          const fallback = inherited(selectedDay, meal)
          const school = scoped && fallback?.source === 'school_week' ? fallback : null
          const error = errors[key]
          return (
            <Card key={meal} className='gap-3 p-4'>
              <div className='flex items-center justify-between gap-2'>
                <label htmlFor={`menu-${key}`} className='text-sm font-bold'>
                  {MEAL[meal]}
                </label>
                {school && !cell.items.trim() ? (
                  <Badge tone='neutral'>Uses school menu</Badge>
                ) : cell.items.trim() ? (
                  <Badge tone='success'>Configured</Badge>
                ) : (
                  <Badge tone='neutral'>Empty</Badge>
                )}
              </div>
              <Textarea
                id={`menu-${key}`}
                rows={3}
                maxLength={500}
                disabled={!canEdit}
                value={cell.items}
                aria-invalid={Boolean(error)}
                placeholder={school?.items ?? 'Items, e.g. Idli, sambar, chutney'}
                onChange={(event) => update(key, { items: event.target.value })}
              />
              <div className='grid gap-1'>
                <label
                  htmlFor={`menu-${key}-nonveg`}
                  className='text-[11px] font-medium text-muted-foreground'
                >
                  Non-veg items (optional)
                </label>
                <Input
                  id={`menu-${key}-nonveg`}
                  aria-label={`${DAY_NAMES[selectedDay]} ${MEAL[meal]} non-veg items`}
                  maxLength={300}
                  disabled={!canEdit}
                  value={cell.non_veg_items}
                  placeholder={school?.non_veg_items ?? 'e.g. Boiled egg, fish fry'}
                  onChange={(event) => update(key, { non_veg_items: event.target.value })}
                />
              </div>
              {error && (
                <p role='alert' className='text-xs font-medium text-destructive'>
                  {error}
                </p>
              )}
            </Card>
          )
        })}
      </div>

      {canEdit && (
        <div className='sticky bottom-4 z-10'>
          <Card className='flex flex-row flex-wrap items-center justify-between gap-3 border-primary/40 px-4 py-3 shadow-lg'>
            <span className='text-sm font-semibold'>
              {dirty ? 'Menu changes not saved' : 'No changes'}
            </span>
            <div className='flex gap-2'>
              <Button
                variant='ghost'
                size='sm'
                disabled={!dirty}
                onClick={() => {
                  setDraft(initial)
                  setErrors({})
                }}
              >
                <RefreshIcon />
                Undo changes
              </Button>
              <Button
                size='sm'
                disabled={!dirty}
                loading={save.isPending}
                onClick={() => void submit()}
              >
                <SaveIcon />
                Save menu
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

export function MessOverrides({ hostelId, canEdit }: { hostelId?: number; canEdit: boolean }) {
  const today = todayIso()
  const overrides = useMessOverrides({ from: today, to: shiftDate(today, 60), hostel_id: hostelId })
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<MessOverride | null>(null)
  const remove = useHostelMutation(careApi.removeOverride)

  const confirmRemove = async () => {
    if (!removing) return
    try {
      await remove.mutateAsync(removing.id)
      alerts.success('Menu change removed', { description: 'The weekly menu applies again.' })
      setRemoving(null)
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
  }

  const columns: Column<MessOverride>[] = [
    {
      key: 'date',
      header: 'DATE',
      cell: (row) => (
        <div className='grid gap-0.5'>
          <span className='font-semibold'>{formatDate(row.menu_date)}</span>
          <span className='text-xs text-muted-foreground'>{MEAL[row.meal]}</span>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'MENU',
      cell: (row) => <OverrideItems row={row} />,
    },
    {
      key: 'scope',
      header: 'FOR',
      hideBelow: 'lg',
      cell: (row) => (
        <Badge tone={row.hostel_id ? 'info' : 'neutral'}>{row.hostel_name ?? 'All hostels'}</Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (row) =>
        canEdit ? (
          <Button
            variant='ghost'
            size='icon-sm'
            className='text-destructive hover:bg-destructive/10'
            aria-label={`Remove the ${MEAL[row.meal]} change on ${formatDate(row.menu_date)}`}
            onClick={() => setRemoving(row)}
          >
            <TrashIcon />
          </Button>
        ) : null,
    },
  ]

  return (
    <Card className='overflow-hidden'>
      <div className='flex flex-wrap items-center gap-2 border-b px-4 py-3'>
        <div className='grid gap-0.5'>
          <h2 className='text-sm font-bold'>Special menus for dates</h2>
          <p className='text-xs text-muted-foreground'>
            Festivals and events in the next 60 days. These win over the weekly menu.
          </p>
        </div>
        {canEdit && (
          <Button size='sm' variant='outline' className='ml-auto' onClick={() => setAdding(true)}>
            <PlusIcon />
            Add date menu
          </Button>
        )}
      </div>
      <DataTable
        rows={overrides.data ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        loading={overrides.isFetching}
        error={overrides.isError ? overrides.error.message : null}
        onRetry={() => overrides.refetch()}
        empty={{
          icon: CalendarHeart,
          title: 'No special menus coming up',
          description: 'Add one for a festival, a holiday or an event day.',
        }}
        card={(row) => (
          <div className='grid gap-2'>
            <div className='flex items-start justify-between gap-2'>
              <div className='grid gap-0.5'>
                <span className='font-semibold'>
                  {formatDate(row.menu_date)} · {MEAL[row.meal]}
                </span>
                <span className='text-xs text-muted-foreground'>
                  {row.hostel_name ?? 'All hostels'}
                </span>
              </div>
              {canEdit && (
                <Button
                  variant='ghost'
                  size='icon-sm'
                  aria-label='Remove this menu change'
                  onClick={() => setRemoving(row)}
                >
                  <TrashIcon />
                </Button>
              )}
            </div>
            <OverrideItems row={row} />
          </div>
        )}
      />

      {adding && <MessOverrideModal defaultHostelId={hostelId} onClose={() => setAdding(false)} />}
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title='Remove this menu change?'
        description={
          removing
            ? `${MEAL[removing.meal]} on ${formatDate(removing.menu_date)} goes back to the weekly menu.`
            : ''
        }
        confirmText='Remove'
        destructive
        loading={remove.isPending}
        onConfirm={() => void confirmRemove()}
      />
    </Card>
  )
}

function OverrideItems({ row }: { row: MessOverride }) {
  return (
    <div className='grid min-w-0 gap-0.5 text-sm'>
      <span>{row.items}</span>
      {row.non_veg_items && (
        <span className='text-xs text-muted-foreground'>Non-veg: {row.non_veg_items}</span>
      )}
      {row.note && <span className='text-xs text-muted-foreground italic'>{row.note}</span>}
    </div>
  )
}
