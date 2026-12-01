import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { FormField } from '@/components/common/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import {
  canteenMenuApi,
  useCanteenMenuMutation,
  useCategoryOptions,
  type FoodItem,
} from '../api-menu'
import { numberOrNull, optionalNumber, textOrNull } from '../labels-menu'
import { applyApiError } from './menu-form-errors'
import { RootError, SwitchRow } from './menu-fields'

const schema = z.object({
  category_id: z.string().min(1, 'Choose a category'),
  name: z.string().trim().min(1, 'Enter a name').max(120, 'Keep it under 120'),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .refine(
      (value) => !value || /^[A-Z0-9-]{1,20}$/.test(value),
      'Use 1 to 20 letters, digits or dashes'
    ),
  price: z
    .string()
    .trim()
    .min(1, 'Enter a price')
    .refine((value) => optionalNumber(value, 0, 100000), 'Enter 0 to 100000'),
  prep_minutes: z.string().refine((value) => optionalNumber(value, 0, 240, true), 'Enter 0 to 240'),
  calories: z.string().refine((value) => optionalNumber(value, 0, 10000, true), 'Enter 0 to 10000'),
  allergens: z.string().trim().max(200, 'Keep it under 200 characters'),
  description: z.string().trim().max(400, 'Keep it under 400 characters'),
  is_veg: z.boolean(),
  available: z.boolean(),
  active: z.boolean(),
})
type Values = z.infer<typeof schema>

const FORM_ID = 'canteen-item-form'

export function MenuItemModal({
  open,
  onOpenChange,
  item,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: FoodItem | null
}) {
  const save = useCanteenMenuMutation(
    ({ id, input }: { id?: number; input: Parameters<typeof canteenMenuApi.createItem>[0] }) =>
      id ? canteenMenuApi.updateItem(id, input) : canteenMenuApi.createItem(input)
  )
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={item ? 'Edit food item' : 'Add food item'}
      description='Items you can put on the daily menu, in combos and on the billing counter.'
      formId={FORM_ID}
      submitText={item ? 'Save item' : 'Add item'}
      loading={save.isPending}
      size='lg'
    >
      {open && (
        <ItemForm
          item={item}
          onSubmit={async (input) => {
            await save.mutateAsync({ id: item?.id, input })
            alerts.success(item ? 'Food item saved' : 'Food item added')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function ItemForm({
  item,
  onSubmit,
}: {
  item: FoodItem | null
  onSubmit: (input: Parameters<typeof canteenMenuApi.createItem>[0]) => Promise<void>
}) {
  const categories = useCategoryOptions()
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      category_id: item ? String(item.category_id) : '',
      name: item?.name ?? '',
      code: item?.code ?? '',
      price: item ? String(item.price) : '',
      prep_minutes: item ? String(item.prep_minutes) : '',
      calories:
        item?.calories !== null && item?.calories !== undefined ? String(item.calories) : '',
      allergens: item?.allergens ?? '',
      description: item?.description ?? '',
      is_veg: item?.is_veg ?? true,
      available: item?.available ?? true,
      active: item?.active ?? true,
    },
  })

  const categoryOptions = (categories.data?.items ?? []).map((row) => ({
    value: String(row.id),
    label: row.name,
  }))
  if (item && !categoryOptions.some((option) => option.value === String(item.category_id))) {
    categoryOptions.unshift({ value: String(item.category_id), label: item.category_name })
  }

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit({
        category_id: Number(values.category_id),
        name: values.name,
        code: textOrNull(values.code),
        description: textOrNull(values.description),
        price: Number(values.price),
        is_veg: values.is_veg,
        prep_minutes: values.prep_minutes.trim() ? Number(values.prep_minutes) : undefined,
        calories: numberOrNull(values.calories),
        allergens: textOrNull(values.allergens),
        available: values.available,
        active: values.active,
      })
    } catch (error) {
      applyApiError(
        error,
        setError,
        [
          'category_id',
          'name',
          'code',
          'description',
          'price',
          'is_veg',
          'prep_minutes',
          'calories',
          'allergens',
          'available',
          'active',
        ],
        {
          FOOD_ITEM_EXISTS: 'name',
          FOOD_ITEM_CODE_EXISTS: 'code',
          CATEGORY_NOT_FOUND: 'category_id',
        }
      )
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4 sm:grid-cols-2'>
      <RootError message={errors.root?.message} />
      <FormField id='item-name' label='Name' required error={errors.name?.message}>
        <Input
          id='item-name'
          autoFocus
          placeholder='Veg Puff'
          aria-invalid={Boolean(errors.name)}
          {...register('name')}
        />
      </FormField>
      <FormField id='item-category' label='Category' required error={errors.category_id?.message}>
        <Controller
          control={control}
          name='category_id'
          render={({ field }) => (
            <Combobox
              id='item-category'
              label='Category'
              value={field.value || undefined}
              options={categoryOptions}
              placeholder='Choose a category'
              emptyText='Add a category first'
              highlightSelected={false}
              invalid={Boolean(errors.category_id)}
              className='sm:w-full'
              onChange={(value) => field.onChange(value ?? '')}
            />
          )}
        />
      </FormField>
      <FormField id='item-price' label='Price (₹)' required error={errors.price?.message}>
        <Input
          id='item-price'
          inputMode='decimal'
          placeholder='20'
          aria-invalid={Boolean(errors.price)}
          {...register('price')}
        />
      </FormField>
      <FormField
        id='item-code'
        label='Code'
        error={errors.code?.message}
        hint='Quick code for the billing counter'
      >
        <Input
          id='item-code'
          placeholder='PUFF'
          className='font-mono uppercase'
          aria-invalid={Boolean(errors.code)}
          {...register('code')}
        />
      </FormField>
      <FormField id='item-prep' label='Prep time (minutes)' error={errors.prep_minutes?.message}>
        <Input
          id='item-prep'
          inputMode='numeric'
          placeholder='10'
          aria-invalid={Boolean(errors.prep_minutes)}
          {...register('prep_minutes')}
        />
      </FormField>
      <FormField id='item-calories' label='Calories' error={errors.calories?.message}>
        <Input
          id='item-calories'
          inputMode='numeric'
          placeholder='250'
          aria-invalid={Boolean(errors.calories)}
          {...register('calories')}
        />
      </FormField>
      <FormField id='item-allergens' label='Allergens' error={errors.allergens?.message}>
        <Input id='item-allergens' placeholder='gluten, nuts' {...register('allergens')} />
      </FormField>
      <FormField
        id='item-description'
        label='Description'
        error={errors.description?.message}
        className='sm:col-span-2'
      >
        <Textarea id='item-description' maxLength={400} {...register('description')} />
      </FormField>
      <Controller
        control={control}
        name='is_veg'
        render={({ field }) => (
          <SwitchRow
            id='item-veg'
            label='Vegetarian'
            checked={field.value}
            onChange={field.onChange}
            hint='Switch off for non-vegetarian items.'
          />
        )}
      />
      <Controller
        control={control}
        name='available'
        render={({ field }) => (
          <SwitchRow
            id='item-available'
            label='Available'
            checked={field.value}
            onChange={field.onChange}
            hint='Switch off when sold out for the day.'
          />
        )}
      />
      <div className='sm:col-span-2'>
        <Controller
          control={control}
          name='active'
          render={({ field }) => (
            <SwitchRow
              id='item-active'
              label='Active'
              checked={field.value}
              onChange={field.onChange}
              hint='Inactive items cannot be added to menus or combos.'
            />
          )}
        />
      </div>
    </form>
  )
}
