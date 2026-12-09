import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { PlusIcon, TrashIcon } from '@/components/common/icon'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { FormField } from '@/components/common/form-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { alerts } from '@/lib/alerts'
import {
  canteenMenuApi,
  useCanteenMenuMutation,
  useItemOptions,
  useMealOptions,
  type DailyEntryKind,
  type DailyMenuEntry,
  type MealSlot,
} from '../api-menu'
import { SLOT_LABEL, formatDayLabel, money, optionalNumber } from '../labels-menu'
import { applyApiError } from './menu-form-errors'
import { RootError } from './menu-fields'

const schema = z.object({
  entries: z
    .array(
      z.object({
        kind: z.enum(['item', 'meal']),
        target_id: z.string().min(1, 'Choose one'),
        price: z.string().refine((value) => optionalNumber(value, 0, 100000), 'Enter 0 to 100000'),
        quantity_limit: z
          .string()
          .refine((value) => optionalNumber(value, 1, 100000, true), 'Enter a whole number'),
        active: z.boolean(),
      })
    )
    .max(100, 'At most 100 entries'),
})
type Values = z.infer<typeof schema>

const FORM_ID = 'canteen-daily-form'

export function MenuDailyModal({
  open,
  onOpenChange,
  date,
  slot,
  entries,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  date: string
  slot: MealSlot
  entries: DailyMenuEntry[]
}) {
  const save = useCanteenMenuMutation(canteenMenuApi.saveDay)
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={`${SLOT_LABEL[slot]} menu`}
      description={`${formatDayLabel(date)}. Saving replaces this slot; entries that stay keep their sold count.`}
      formId={FORM_ID}
      submitText='Save menu'
      loading={save.isPending}
      size='xl'
    >
      {open && (
        <DailyForm
          entries={entries}
          onSubmit={async (list) => {
            await save.mutateAsync({ date, slot, entries: list })
            alerts.success('Menu saved')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function DailyForm({
  entries,
  onSubmit,
}: {
  entries: DailyMenuEntry[]
  onSubmit: (list: Parameters<typeof canteenMenuApi.saveDay>[0]['entries']) => Promise<void>
}) {
  const foods = useItemOptions()
  const meals = useMealOptions()
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      entries: entries.map((entry) => ({
        kind: entry.kind,
        target_id: String(entry.kind === 'item' ? entry.food_item_id : entry.meal_id),
        price: entry.price === null ? '' : String(entry.price),
        quantity_limit: entry.quantity_limit === null ? '' : String(entry.quantity_limit),
        active: entry.active,
      })),
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'entries' })
  const rows = useWatch({ control, name: 'entries' })

  const catalog = (kind: DailyEntryKind) => {
    const map = new Map<string, { label: string; price: number }>()
    entries
      .filter((entry) => entry.kind === kind)
      .forEach((entry) =>
        map.set(String(kind === 'item' ? entry.food_item_id : entry.meal_id), {
          label: entry.name,
          price: entry.base_price,
        })
      )
    const source = kind === 'item' ? foods.data?.items : meals.data?.items
    ;(source ?? []).forEach((row) => map.set(String(row.id), { label: row.name, price: row.price }))
    return map
  }
  const lookups = { item: catalog('item'), meal: catalog('meal') }

  const optionsFor = (index: number, kind: DailyEntryKind) => {
    const taken = new Set(
      rows
        .filter((row, position) => position !== index && row.kind === kind)
        .map((row) => row.target_id)
    )
    return [...lookups[kind].entries()]
      .filter(([id]) => !taken.has(id))
      .map(([id, entry]) => ({ value: id, label: entry.label, hint: money(entry.price) }))
  }

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(
        values.entries.map((row) => ({
          food_item_id: row.kind === 'item' ? Number(row.target_id) : null,
          meal_id: row.kind === 'meal' ? Number(row.target_id) : null,
          price: row.price.trim() ? Number(row.price) : null,
          quantity_limit: row.quantity_limit.trim() ? Number(row.quantity_limit) : null,
          active: row.active,
        }))
      )
    } catch (error) {
      applyApiError(error, setError, [])
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-3'>
      <RootError message={errors.root?.message ?? errors.entries?.message} />
      {fields.length === 0 && (
        <p className='rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground'>
          Nothing scheduled. Add items or meals below, or save to clear this slot.
        </p>
      )}
      {fields.map((field, index) => {
        const kind = rows[index]?.kind ?? field.kind
        const base = lookups[kind].get(rows[index]?.target_id ?? '')?.price
        return (
          <div
            key={field.id}
            className='grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_8rem_8rem_auto_auto] sm:items-start'
          >
            <FormField
              id={`daily-target-${index}`}
              label={kind === 'item' ? 'Food item' : 'Meal or combo'}
              error={errors.entries?.[index]?.target_id?.message}
            >
              <Controller
                control={control}
                name={`entries.${index}.target_id`}
                render={({ field: input }) => (
                  <Combobox
                    id={`daily-target-${index}`}
                    label={kind === 'item' ? 'Food item' : 'Meal or combo'}
                    value={input.value || undefined}
                    options={optionsFor(index, kind)}
                    placeholder={kind === 'item' ? 'Choose an item' : 'Choose a meal'}
                    emptyText='Nothing to add yet'
                    highlightSelected={false}
                    invalid={Boolean(errors.entries?.[index]?.target_id)}
                    className='sm:w-full'
                    onChange={(value) => input.onChange(value ?? '')}
                  />
                )}
              />
            </FormField>
            <FormField
              id={`daily-price-${index}`}
              label='Day price (₹)'
              error={errors.entries?.[index]?.price?.message}
              hint={base === undefined ? undefined : `Usual ${money(base)}`}
            >
              <Input
                id={`daily-price-${index}`}
                inputMode='decimal'
                placeholder='Usual'
                aria-invalid={Boolean(errors.entries?.[index]?.price)}
                {...register(`entries.${index}.price`)}
              />
            </FormField>
            <FormField
              id={`daily-limit-${index}`}
              label='Quantity limit'
              error={errors.entries?.[index]?.quantity_limit?.message}
            >
              <Input
                id={`daily-limit-${index}`}
                inputMode='numeric'
                placeholder='No limit'
                aria-invalid={Boolean(errors.entries?.[index]?.quantity_limit)}
                {...register(`entries.${index}.quantity_limit`)}
              />
            </FormField>
            <div className='grid gap-1.5'>
              <span className='text-xs font-semibold'>On sale</span>
              <Controller
                control={control}
                name={`entries.${index}.active`}
                render={({ field: input }) => (
                  <Switch
                    aria-label='On sale'
                    checked={input.value}
                    onCheckedChange={input.onChange}
                    className='mt-2'
                  />
                )}
              />
            </div>
            <Button
              type='button'
              size='icon-sm'
              variant='outline'
              className='sm:mt-[1.375rem]'
              aria-label='Remove entry'
              onClick={() => remove(index)}
            >
              <TrashIcon />
            </Button>
          </div>
        )
      })}
      <div className='flex flex-wrap items-center gap-2'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() =>
            append({ kind: 'item', target_id: '', price: '', quantity_limit: '', active: true })
          }
        >
          <PlusIcon />
          Add food item
        </Button>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() =>
            append({ kind: 'meal', target_id: '', price: '', quantity_limit: '', active: true })
          }
        >
          <PlusIcon />
          Add meal or combo
        </Button>
        <Badge tone='neutral' className='ml-auto'>
          {fields.length} scheduled
        </Badge>
      </div>
    </form>
  )
}
