import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { PlusIcon, TrashIcon } from '@/components/common/icon'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { FormField } from '@/components/common/form-field'
import { SegmentedControl } from '@/components/common/segmented-control'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import {
  MEAL_KINDS,
  canteenMenuApi,
  useCanteenMenuMutation,
  useItemOptions,
  type FoodItem,
  type Meal,
} from '../api-menu'
import { KIND_LABEL, money, optionList, optionalNumber, textOrNull } from '../labels-menu'
import { applyApiError } from './menu-form-errors'
import { RootError, SwitchRow } from './menu-fields'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(120, 'Keep it under 120'),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .refine(
      (value) => !value || /^[A-Z0-9-]{1,20}$/.test(value),
      'Use 1 to 20 letters, digits or dashes'
    ),
  kind: z.enum(MEAL_KINDS),
  price: z
    .string()
    .trim()
    .min(1, 'Enter a price')
    .refine((value) => optionalNumber(value, 0, 100000), 'Enter 0 to 100000'),
  description: z.string().trim().max(400, 'Keep it under 400 characters'),
  active: z.boolean(),
  items: z
    .array(
      z.object({
        food_item_id: z.string().min(1, 'Choose an item'),
        quantity: z
          .string()
          .trim()
          .refine((value) => optionalNumber(value, 1, 50, true) && value !== '', 'Enter 1 to 50'),
      })
    )
    .min(1, 'Add at least one item')
    .max(30, 'At most 30 items'),
})
type Values = z.infer<typeof schema>

const FORM_ID = 'canteen-meal-form'

export function MenuMealModal({
  open,
  onOpenChange,
  item,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: Meal | null
}) {
  const save = useCanteenMenuMutation(
    ({ id, input }: { id?: number; input: Parameters<typeof canteenMenuApi.createMeal>[0] }) =>
      id ? canteenMenuApi.updateMeal(id, input) : canteenMenuApi.createMeal(input)
  )
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={item ? 'Edit meal or combo' : 'Add meal or combo'}
      description='Bundle food items at one price. The saving shows how much cheaper it is than buying each.'
      formId={FORM_ID}
      submitText={item ? 'Save' : 'Add'}
      loading={save.isPending}
      size='lg'
    >
      {open && (
        <MealForm
          item={item}
          onSubmit={async (input) => {
            await save.mutateAsync({ id: item?.id, input })
            alerts.success(item ? 'Meal saved' : 'Meal added')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function MealForm({
  item,
  onSubmit,
}: {
  item: Meal | null
  onSubmit: (input: Parameters<typeof canteenMenuApi.createMeal>[0]) => Promise<void>
}) {
  const foods = useItemOptions()
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: item?.name ?? '',
      code: item?.code ?? '',
      kind: item?.kind ?? 'meal',
      price: item ? String(item.price) : '',
      description: item?.description ?? '',
      active: item?.active ?? true,
      items: item
        ? item.items.map((line) => ({
            food_item_id: String(line.food_item_id),
            quantity: String(line.quantity),
          }))
        : [{ food_item_id: '', quantity: '1' }],
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const lines = useWatch({ control, name: 'items' })
  const priceText = useWatch({ control, name: 'price' })
  const kind = useWatch({ control, name: 'kind' })

  const catalog = new Map<string, { label: string; price: number }>()
  item?.items.forEach((line) =>
    catalog.set(String(line.food_item_id), { label: line.name, price: line.price })
  )
  ;(foods.data?.items ?? []).forEach((row: FoodItem) =>
    catalog.set(String(row.id), { label: row.name, price: row.price })
  )

  const optionsFor = (index: number) => {
    const taken = new Set(
      lines.filter((_, position) => position !== index).map((line) => line.food_item_id)
    )
    return [...catalog.entries()]
      .filter(([id]) => !taken.has(id))
      .map(([id, entry]) => ({ value: id, label: entry.label, hint: money(entry.price) }))
  }

  const itemTotal = lines.reduce((sum, line) => {
    const quantity = Number(line.quantity)
    const price = catalog.get(line.food_item_id)?.price ?? 0
    return sum + (Number.isFinite(quantity) ? quantity * price : 0)
  }, 0)
  const price = Number(priceText)
  const saving = Number.isFinite(price) && priceText.trim() ? itemTotal - price : null

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit({
        name: values.name,
        code: textOrNull(values.code),
        kind: values.kind,
        description: textOrNull(values.description),
        price: Number(values.price),
        active: values.active,
        items: values.items.map((line) => ({
          food_item_id: Number(line.food_item_id),
          quantity: Number(line.quantity),
        })),
      })
    } catch (error) {
      applyApiError(
        error,
        setError,
        ['name', 'code', 'kind', 'description', 'price', 'active', 'items'],
        { MEAL_EXISTS: 'name', MEAL_CODE_EXISTS: 'code' }
      )
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4 sm:grid-cols-2'>
      <RootError message={errors.root?.message} />
      <FormField id='meal-name' label='Name' required error={errors.name?.message}>
        <Input
          id='meal-name'
          autoFocus
          placeholder='Snack Combo'
          aria-invalid={Boolean(errors.name)}
          {...register('name')}
        />
      </FormField>
      <FormField id='meal-kind' label='Kind' error={errors.kind?.message}>
        <SegmentedControl
          label='Kind'
          value={kind}
          onChange={(value) => setValue('kind', value)}
          options={optionList(KIND_LABEL)}
          className='justify-self-start'
        />
      </FormField>
      <FormField id='meal-price' label='Price (₹)' required error={errors.price?.message}>
        <Input
          id='meal-price'
          inputMode='decimal'
          placeholder='50'
          aria-invalid={Boolean(errors.price)}
          {...register('price')}
        />
      </FormField>
      <FormField id='meal-code' label='Code' error={errors.code?.message}>
        <Input
          id='meal-code'
          placeholder='COMBO1'
          className='font-mono uppercase'
          aria-invalid={Boolean(errors.code)}
          {...register('code')}
        />
      </FormField>
      <div className='grid gap-3 sm:col-span-2'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <span className='text-xs font-semibold'>Items</span>
          <span className='tabular text-xs text-muted-foreground'>
            Items total {money(itemTotal)}
            {saving !== null && (
              <span className={saving >= 0 ? 'text-success' : 'text-destructive'}>
                {' · '}
                {saving >= 0 ? `Saving ${money(saving)}` : `Costs ${money(-saving)} more`}
              </span>
            )}
          </span>
        </div>
        {fields.map((field, index) => (
          <div key={field.id} className='grid gap-2 sm:grid-cols-[1fr_7rem_auto] sm:items-start'>
            <FormField
              id={`meal-item-${index}`}
              label='Food item'
              error={errors.items?.[index]?.food_item_id?.message}
            >
              <Controller
                control={control}
                name={`items.${index}.food_item_id`}
                render={({ field: input }) => (
                  <Combobox
                    id={`meal-item-${index}`}
                    label='Food item'
                    value={input.value || undefined}
                    options={optionsFor(index)}
                    placeholder='Choose an item'
                    emptyText='Add food items first'
                    highlightSelected={false}
                    invalid={Boolean(errors.items?.[index]?.food_item_id)}
                    className='sm:w-full'
                    onChange={(value) => input.onChange(value ?? '')}
                  />
                )}
              />
            </FormField>
            <FormField
              id={`meal-qty-${index}`}
              label='Quantity'
              error={errors.items?.[index]?.quantity?.message}
            >
              <Input
                id={`meal-qty-${index}`}
                inputMode='numeric'
                aria-invalid={Boolean(errors.items?.[index]?.quantity)}
                {...register(`items.${index}.quantity`)}
              />
            </FormField>
            <Button
              type='button'
              size='icon-sm'
              variant='outline'
              className='sm:mt-[1.375rem]'
              aria-label='Remove item'
              disabled={fields.length === 1}
              onClick={() => remove(index)}
            >
              <TrashIcon />
            </Button>
          </div>
        ))}
        {errors.items?.message && (
          <p role='alert' className='text-xs font-medium text-destructive'>
            {errors.items.message}
          </p>
        )}
        <Button
          type='button'
          variant='outline'
          size='sm'
          className='justify-self-start'
          onClick={() => append({ food_item_id: '', quantity: '1' })}
        >
          <PlusIcon />
          Add item
        </Button>
      </div>
      <FormField
        id='meal-description'
        label='Description'
        error={errors.description?.message}
        className='sm:col-span-2'
      >
        <Textarea id='meal-description' maxLength={400} {...register('description')} />
      </FormField>
      <div className='sm:col-span-2'>
        <Controller
          control={control}
          name='active'
          render={({ field }) => (
            <SwitchRow
              id='meal-active'
              label='Active'
              checked={field.value}
              onChange={field.onChange}
              hint='Inactive meals cannot be added to menus.'
            />
          )}
        />
      </div>
    </form>
  )
}
