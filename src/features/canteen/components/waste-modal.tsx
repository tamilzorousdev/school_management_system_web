import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { DatePicker } from '@/components/common/date-picker'
import { FormField } from '@/components/common/form-field'
import { SegmentedControl } from '@/components/common/segmented-control'
import { Input } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import {
  canteenSupplyApi,
  STOCK_UNITS,
  useSupplyMutation,
  WASTE_REASONS,
  type WasteInput,
} from '../api-supply'
import {
  blankToNull,
  mapApiError,
  options,
  optionalDecimalField,
  quantityField,
  STOCK_UNIT_OPTIONS,
  todayIso,
  WASTE_REASON,
} from '../labels-supply'
import { FoodItemPicker, FormAlert, StockItemPicker } from './supply-shared'

const FORM_ID = 'canteen-waste-form'

const SOURCES = [
  { value: 'food', label: 'Cooked dish' },
  { value: 'stock', label: 'Stock item' },
  { value: 'other', label: 'Other' },
] as const

const schema = z
  .object({
    waste_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
    source: z.enum(['food', 'stock', 'other']),
    food_item_id: z.string(),
    stock_item_id: z.string(),
    item_name: z.string().trim().max(120, 'Keep it under 120 characters'),
    quantity: quantityField(3),
    unit: z.enum(STOCK_UNITS, { message: 'Choose a unit' }),
    reason: z.enum(WASTE_REASONS, { message: 'Choose a reason' }),
    cost: optionalDecimalField(2, 'Enter an amount like 150'),
    note: z.string().trim().max(300, 'Keep it under 300 characters'),
  })
  .superRefine((values, context) => {
    if (values.source === 'food' && !values.food_item_id)
      context.addIssue({ code: 'custom', path: ['food_item_id'], message: 'Choose the dish' })
    if (values.source === 'stock' && !values.stock_item_id)
      context.addIssue({
        code: 'custom',
        path: ['stock_item_id'],
        message: 'Choose the stock item',
      })
    if (values.source === 'other' && !values.item_name)
      context.addIssue({ code: 'custom', path: ['item_name'], message: 'Say what was wasted' })
  })

type FormValues = z.infer<typeof schema>

export function WasteModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const create = useSupplyMutation((input: WasteInput) => canteenSupplyApi.createWaste(input))
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title='Record food waste'
      description='Waste of a stock item also deducts it from stock.'
      formId={FORM_ID}
      submitText='Record waste'
      loading={create.isPending}
      size='lg'
    >
      {open && (
        <WasteForm
          onSubmit={async (values) => {
            await create.mutateAsync({
              waste_date: values.waste_date,
              food_item_id: values.source === 'food' ? Number(values.food_item_id) : null,
              stock_item_id: values.source === 'stock' ? Number(values.stock_item_id) : null,
              item_name: values.source === 'other' ? values.item_name : null,
              quantity: Number(values.quantity),
              unit: values.unit,
              reason: values.reason,
              cost: values.cost ? Number(values.cost) : undefined,
              note: blankToNull(values.note),
            })
            alerts.success('Waste recorded')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function WasteForm({ onSubmit }: { onSubmit: (values: FormValues) => Promise<void> }) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      waste_date: todayIso(),
      source: 'food',
      food_item_id: '',
      stock_item_id: '',
      item_name: '',
      quantity: '',
      unit: 'pcs',
      reason: 'leftover',
      cost: '',
      note: '',
    },
  })
  const source = useWatch({ control, name: 'source' })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      mapApiError(
        error,
        setError,
        [
          'waste_date',
          'food_item_id',
          'stock_item_id',
          'item_name',
          'quantity',
          'unit',
          'reason',
          'cost',
          'note',
        ],
        {
          WASTE_ITEM_REQUIRED: 'item_name',
          STOCK_INSUFFICIENT: 'quantity',
          FOOD_ITEM_NOT_FOUND: 'food_item_id',
          STOCK_ITEM_NOT_FOUND: 'stock_item_id',
        }
      )
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormAlert message={errors.root?.message} />
      <div className='grid gap-4 sm:grid-cols-2'>
        <FormField id='waste-date' label='Date' required error={errors.waste_date?.message}>
          <Controller
            control={control}
            name='waste_date'
            render={({ field }) => (
              <DatePicker
                id='waste-date'
                value={field.value}
                max={todayIso()}
                onChange={(value: string) => field.onChange(value)}
                invalid={Boolean(errors.waste_date)}
              />
            )}
          />
        </FormField>
        <FormField id='waste-reason' label='Reason' required error={errors.reason?.message}>
          <Controller
            control={control}
            name='reason'
            render={({ field }) => (
              <Combobox
                id='waste-reason'
                label='Reason'
                value={field.value}
                options={options(WASTE_REASON)}
                placeholder='Choose reason'
                invalid={Boolean(errors.reason)}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
        <FormField id='waste-source' label='What was wasted' className='sm:col-span-2'>
          <Controller
            control={control}
            name='source'
            render={({ field }) => (
              <SegmentedControl
                label='What was wasted'
                value={field.value}
                onChange={field.onChange}
                options={[...SOURCES]}
                className='flex w-full [&>button]:flex-1'
              />
            )}
          />
        </FormField>
        {source === 'food' && (
          <FormField
            id='waste-food'
            label='Dish'
            required
            error={errors.food_item_id?.message}
            className='sm:col-span-2'
          >
            <Controller
              control={control}
              name='food_item_id'
              render={({ field }) => (
                <FoodItemPicker
                  id='waste-food'
                  label='Dish'
                  value={field.value || undefined}
                  invalid={Boolean(errors.food_item_id)}
                  onChange={(value) => field.onChange(value ?? '')}
                />
              )}
            />
          </FormField>
        )}
        {source === 'stock' && (
          <FormField
            id='waste-stock'
            label='Stock item'
            required
            error={errors.stock_item_id?.message}
            className='sm:col-span-2'
          >
            <Controller
              control={control}
              name='stock_item_id'
              render={({ field }) => (
                <StockItemPicker
                  id='waste-stock'
                  label='Stock item'
                  value={field.value || undefined}
                  invalid={Boolean(errors.stock_item_id)}
                  onChange={(value) => field.onChange(value ?? '')}
                  onPick={(item) => {
                    if (!item) return
                    setValue('unit', item.unit)
                  }}
                />
              )}
            />
          </FormField>
        )}
        {source === 'other' && (
          <FormField
            id='waste-name'
            label='Item'
            required
            error={errors.item_name?.message}
            className='sm:col-span-2'
          >
            <Input
              id='waste-name'
              autoComplete='off'
              placeholder='Leftover dosa batter'
              aria-invalid={Boolean(errors.item_name)}
              {...register('item_name')}
            />
          </FormField>
        )}
        <FormField id='waste-qty' label='Quantity' required error={errors.quantity?.message}>
          <Input
            id='waste-qty'
            inputMode='decimal'
            aria-invalid={Boolean(errors.quantity)}
            {...register('quantity')}
          />
        </FormField>
        <FormField id='waste-unit' label='Unit' required error={errors.unit?.message}>
          <Controller
            control={control}
            name='unit'
            render={({ field }) => (
              <Combobox
                id='waste-unit'
                label='Unit'
                value={field.value}
                options={STOCK_UNIT_OPTIONS}
                placeholder='Choose unit'
                invalid={Boolean(errors.unit)}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
        <FormField
          id='waste-cost'
          label='Cost'
          hint='Estimated from the recipe or stock cost when left empty'
          error={errors.cost?.message}
        >
          <Input
            id='waste-cost'
            inputMode='decimal'
            aria-invalid={Boolean(errors.cost)}
            {...register('cost')}
          />
        </FormField>
        <FormField id='waste-note' label='Note' error={errors.note?.message}>
          <Input
            id='waste-note'
            autoComplete='off'
            placeholder='Unsold after lunch'
            aria-invalid={Boolean(errors.note)}
            {...register('note')}
          />
        </FormField>
      </div>
    </form>
  )
}
