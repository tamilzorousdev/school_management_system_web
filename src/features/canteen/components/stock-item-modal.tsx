import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { DatePicker } from '@/components/common/date-picker'
import { FormField } from '@/components/common/form-field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { alerts } from '@/lib/alerts'
import {
  canteenSupplyApi,
  STOCK_UNITS,
  useSupplyMutation,
  type StockItem,
  type StockItemInput,
} from '../api-supply'
import {
  blankToNull,
  mapApiError,
  optionalDateField,
  STOCK_UNIT_OPTIONS,
  zeroOrMoreField,
} from '../labels-supply'
import { FormAlert, SupplierPicker } from './supply-shared'

const FORM_ID = 'canteen-stock-item-form'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter the item name').max(120, 'Keep it under 120 characters'),
  code: z.string().trim().max(20, 'Keep it under 20 characters'),
  unit: z.enum(STOCK_UNITS, { message: 'Choose a unit' }),
  reorder_level: zeroOrMoreField(3),
  cost_per_unit: zeroOrMoreField(2, 'Enter an amount like 62.50'),
  opening_quantity: zeroOrMoreField(3),
  expiry_date: optionalDateField,
  supplier_id: z.string(),
  active: z.boolean(),
})

type FormValues = z.infer<typeof schema>

export function StockItemModal({
  open,
  onOpenChange,
  item,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: StockItem | null
}) {
  const save = useSupplyMutation((input: StockItemInput) =>
    item
      ? canteenSupplyApi.updateStockItem(item.id, input)
      : canteenSupplyApi.createStockItem(input)
  )
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={item ? 'Edit stock item' : 'Add stock item'}
      description='Raw material the kitchen uses. Quantities change through purchases, adjustments and kitchen batches.'
      formId={FORM_ID}
      submitText={item ? 'Save changes' : 'Add item'}
      loading={save.isPending}
      size='lg'
    >
      {open && (
        <StockItemForm
          item={item}
          onSubmit={async (values) => {
            const input: StockItemInput = {
              name: values.name,
              code: blankToNull(values.code),
              unit: values.unit,
              reorder_level: Number(values.reorder_level),
              cost_per_unit: Number(values.cost_per_unit),
              expiry_date: values.expiry_date || null,
              supplier_id: values.supplier_id ? Number(values.supplier_id) : null,
              active: values.active,
            }
            if (!item && Number(values.opening_quantity) > 0) {
              input.opening_quantity = Number(values.opening_quantity)
            }
            await save.mutateAsync(input)
            alerts.success(item ? 'Stock item saved' : 'Stock item added')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function StockItemForm({
  item,
  onSubmit,
}: {
  item: StockItem | null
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
      name: item?.name ?? '',
      code: item?.code ?? '',
      unit: item?.unit ?? 'kg',
      reorder_level: item ? String(item.reorder_level) : '0',
      cost_per_unit: item ? String(item.cost_per_unit) : '0',
      opening_quantity: '0',
      expiry_date: item?.expiry_date ?? '',
      supplier_id: item?.supplier ? String(item.supplier.id) : '',
      active: item?.active ?? true,
    },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      mapApiError(
        error,
        setError,
        [
          'name',
          'code',
          'unit',
          'reorder_level',
          'cost_per_unit',
          'opening_quantity',
          'expiry_date',
          'supplier_id',
        ],
        { STOCK_ITEM_EXISTS: 'name', SUPPLIER_INACTIVE: 'supplier_id' }
      )
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormAlert message={errors.root?.message} />
      <div className='grid gap-4 sm:grid-cols-2'>
        <FormField id='stock-name' label='Name' required error={errors.name?.message}>
          <Input
            id='stock-name'
            autoFocus
            autoComplete='off'
            placeholder='Basmati rice'
            aria-invalid={Boolean(errors.name)}
            {...register('name')}
          />
        </FormField>
        <FormField id='stock-code' label='Code' error={errors.code?.message}>
          <Input
            id='stock-code'
            autoComplete='off'
            placeholder='RICE01'
            className='uppercase'
            aria-invalid={Boolean(errors.code)}
            {...register('code')}
          />
        </FormField>
        <FormField id='stock-unit' label='Unit' required error={errors.unit?.message}>
          <Controller
            control={control}
            name='unit'
            render={({ field }) => (
              <Combobox
                id='stock-unit'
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
        <FormField id='stock-supplier' label='Supplier' error={errors.supplier_id?.message}>
          <Controller
            control={control}
            name='supplier_id'
            render={({ field }) => (
              <SupplierPicker
                id='stock-supplier'
                label='Filter by supplier'
                allLabel='No supplier'
                value={field.value || undefined}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
        <FormField
          id='stock-reorder'
          label='Reorder level'
          hint='Alert when stock falls to this level'
          error={errors.reorder_level?.message}
        >
          <Input
            id='stock-reorder'
            inputMode='decimal'
            aria-invalid={Boolean(errors.reorder_level)}
            {...register('reorder_level')}
          />
        </FormField>
        <FormField id='stock-cost' label='Cost per unit' error={errors.cost_per_unit?.message}>
          <Input
            id='stock-cost'
            inputMode='decimal'
            aria-invalid={Boolean(errors.cost_per_unit)}
            {...register('cost_per_unit')}
          />
        </FormField>
        {!item && (
          <FormField
            id='stock-opening'
            label='Opening quantity'
            hint='Recorded as an adjustment'
            error={errors.opening_quantity?.message}
          >
            <Input
              id='stock-opening'
              inputMode='decimal'
              aria-invalid={Boolean(errors.opening_quantity)}
              {...register('opening_quantity')}
            />
          </FormField>
        )}
        <FormField id='stock-expiry' label='Expiry date' error={errors.expiry_date?.message}>
          <Controller
            control={control}
            name='expiry_date'
            render={({ field }) => (
              <DatePicker
                id='stock-expiry'
                value={field.value}
                onChange={(value: string) => field.onChange(value)}
                placeholder='No expiry'
                clearable
                invalid={Boolean(errors.expiry_date)}
              />
            )}
          />
        </FormField>
        <Controller
          control={control}
          name='active'
          render={({ field }) => (
            <div className='flex items-center justify-between gap-3 rounded-md border px-3 py-2 sm:col-span-2'>
              <label htmlFor='stock-active' className='text-sm font-semibold'>
                In use
              </label>
              <Switch id='stock-active' checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
      </div>
    </form>
  )
}
