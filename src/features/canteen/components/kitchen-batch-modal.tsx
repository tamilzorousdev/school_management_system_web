import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { DatePicker } from '@/components/common/date-picker'
import { FormField } from '@/components/common/form-field'
import { Input } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import {
  canteenSupplyApi,
  MEAL_SLOTS,
  useSupplyMutation,
  type KitchenBatch,
  type MealSlot,
} from '../api-supply'
import { blankToNull, mapApiError, SLOT_OPTIONS, todayIso } from '../labels-supply'
import { CookPicker, FoodItemPicker, FormAlert } from './supply-shared'

const FORM_ID = 'canteen-batch-form'

const schema = z.object({
  batch_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
  slot: z.enum(MEAL_SLOTS, { message: 'Choose a meal' }),
  food_item_id: z.string().min(1, 'Choose the dish'),
  planned_quantity: z
    .string()
    .trim()
    .refine(
      (value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 100000,
      'Enter a whole number of portions'
    ),
  cook_id: z.string(),
  note: z.string().trim().max(300, 'Keep it under 300 characters'),
})

type FormValues = z.infer<typeof schema>

export interface BatchPreset {
  batch_date: string
  slot: MealSlot
  food_item_id?: number
  planned_quantity?: number
}

export function BatchModal({
  open,
  onOpenChange,
  batch,
  preset,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  batch: KitchenBatch | null
  preset: BatchPreset
}) {
  const save = useSupplyMutation((values: FormValues) =>
    batch
      ? canteenSupplyApi.updateBatch(batch.id, {
          planned_quantity: Number(values.planned_quantity),
          cook_id: values.cook_id ? Number(values.cook_id) : null,
          note: blankToNull(values.note),
        })
      : canteenSupplyApi.createBatch({
          batch_date: values.batch_date,
          slot: values.slot,
          food_item_id: Number(values.food_item_id),
          planned_quantity: Number(values.planned_quantity),
          cook_id: values.cook_id ? Number(values.cook_id) : null,
          note: blankToNull(values.note),
        })
  )
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={batch ? 'Edit batch' : 'Plan a batch'}
      description='A batch is a quantity of one dish the kitchen cooks for a meal.'
      formId={FORM_ID}
      submitText={batch ? 'Save changes' : 'Plan batch'}
      loading={save.isPending}
    >
      {open && (
        <BatchForm
          batch={batch}
          preset={preset}
          onSubmit={async (values) => {
            await save.mutateAsync(values)
            alerts.success(batch ? 'Batch saved' : 'Batch planned')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function BatchForm({
  batch,
  preset,
  onSubmit,
}: {
  batch: KitchenBatch | null
  preset: BatchPreset
  onSubmit: (values: FormValues) => Promise<void>
}) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      batch_date: batch?.batch_date ?? preset.batch_date ?? todayIso(),
      slot: batch?.slot ?? preset.slot,
      food_item_id: batch
        ? String(batch.food_item_id)
        : preset.food_item_id
          ? String(preset.food_item_id)
          : '',
      planned_quantity: String(batch?.planned_quantity ?? preset.planned_quantity ?? ''),
      cook_id: batch?.cook ? String(batch.cook.id) : '',
      note: batch?.note ?? '',
    },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      mapApiError(
        error,
        setError,
        ['batch_date', 'slot', 'food_item_id', 'planned_quantity', 'cook_id', 'note'],
        { FOOD_ITEM_NOT_FOUND: 'food_item_id', CANTEEN_STAFF_NOT_FOUND: 'cook_id' }
      )
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormAlert message={errors.root?.message} />
      <div className='grid gap-4 sm:grid-cols-2'>
        <FormField id='batch-date' label='Date' required error={errors.batch_date?.message}>
          <Controller
            control={control}
            name='batch_date'
            render={({ field }) => (
              <DatePicker
                id='batch-date'
                value={field.value}
                disabled={Boolean(batch)}
                onChange={(value: string) => field.onChange(value)}
                invalid={Boolean(errors.batch_date)}
              />
            )}
          />
        </FormField>
        <FormField id='batch-slot' label='Meal' required error={errors.slot?.message}>
          <Controller
            control={control}
            name='slot'
            render={({ field }) => (
              <Combobox
                id='batch-slot'
                label='Meal'
                value={field.value}
                options={SLOT_OPTIONS}
                placeholder='Choose meal'
                invalid={Boolean(errors.slot)}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
        <FormField
          id='batch-food'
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
                id='batch-food'
                label='Dish'
                value={field.value || undefined}
                invalid={Boolean(errors.food_item_id)}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
        <FormField
          id='batch-qty'
          label='Portions'
          required
          error={errors.planned_quantity?.message}
        >
          <Input
            id='batch-qty'
            inputMode='numeric'
            autoFocus
            aria-invalid={Boolean(errors.planned_quantity)}
            {...register('planned_quantity')}
          />
        </FormField>
        <FormField id='batch-cook' label='Cook' error={errors.cook_id?.message}>
          <Controller
            control={control}
            name='cook_id'
            render={({ field }) => (
              <CookPicker
                id='batch-cook'
                label='Filter by cook'
                allLabel='No cook assigned'
                value={field.value || undefined}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
        <FormField
          id='batch-note'
          label='Note'
          error={errors.note?.message}
          className='sm:col-span-2'
        >
          <Input
            id='batch-note'
            autoComplete='off'
            placeholder='Less spicy'
            aria-invalid={Boolean(errors.note)}
            {...register('note')}
          />
        </FormField>
      </div>
    </form>
  )
}
