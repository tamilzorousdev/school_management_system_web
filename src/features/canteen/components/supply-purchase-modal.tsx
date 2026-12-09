import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { PlusIcon, TrashIcon } from '@/components/common/icon'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { DatePicker } from '@/components/common/date-picker'
import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { Input, Textarea } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { canteenSupplyApi, useSupplyMutation, type PurchaseInput } from '../api-supply'
import {
  blankToNull,
  isDecimal,
  mapApiError,
  money,
  optionalDateField,
  quantityField,
  todayIso,
  zeroOrMoreField,
} from '../labels-supply'
import { FormAlert, StockItemPicker, SupplierPicker } from './supply-shared'

const FORM_ID = 'canteen-purchase-form'

const line = z.object({
  stock_item_id: z.string().min(1, 'Choose an item'),
  unit: z.string(),
  quantity: quantityField(3),
  unit_cost: zeroOrMoreField(2, 'Enter the cost'),
})

const schema = z.object({
  supplier_id: z.string().min(1, 'Choose the supplier'),
  order_date: optionalDateField,
  expected_date: optionalDateField,
  note: z.string().trim().max(300, 'Keep it under 300 characters'),
  lines: z
    .array(line)
    .min(1, 'Add at least one item')
    .refine(
      (lines) => new Set(lines.map((item) => item.stock_item_id)).size === lines.length,
      'Each item can be added once'
    ),
})

type FormValues = z.infer<typeof schema>

const emptyLine = () => ({ stock_item_id: '', unit: '', quantity: '', unit_cost: '' })

export function PurchaseModal({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated?: (id: number) => void
}) {
  const create = useSupplyMutation((input: PurchaseInput) => canteenSupplyApi.createPurchase(input))
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title='New purchase order'
      description='Saved as a draft. Place the order from the order sheet, then receive the stock when it arrives.'
      formId={FORM_ID}
      submitText='Create order'
      loading={create.isPending}
      size='xl'
    >
      {open && (
        <PurchaseForm
          onSubmit={async (values) => {
            const purchase = await create.mutateAsync({
              supplier_id: Number(values.supplier_id),
              order_date: values.order_date || undefined,
              expected_date: values.expected_date || undefined,
              note: blankToNull(values.note),
              lines: values.lines.map((item) => ({
                stock_item_id: Number(item.stock_item_id),
                quantity: Number(item.quantity),
                unit_cost: Number(item.unit_cost),
              })),
            })
            alerts.success('Purchase order created', { description: purchase.po_no })
            onOpenChange(false)
            onCreated?.(purchase.id)
          }}
        />
      )}
    </AppModal>
  )
}

function PurchaseForm({ onSubmit }: { onSubmit: (values: FormValues) => Promise<void> }) {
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
      supplier_id: '',
      order_date: todayIso(),
      expected_date: '',
      note: '',
      lines: [emptyLine()],
    },
  })
  const fields = useFieldArray({ control, name: 'lines' })
  const lines = useWatch({ control, name: 'lines' })
  const total = lines.reduce(
    (sum, item) =>
      isDecimal(item.quantity, 3) && isDecimal(item.unit_cost, 2)
        ? sum + Number(item.quantity) * Number(item.unit_cost)
        : sum,
    0
  )

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      mapApiError(
        error,
        setError,
        ['supplier_id', 'order_date', 'expected_date', 'note', 'lines'],
        {
          SUPPLIER_INACTIVE: 'supplier_id',
          PURCHASE_DATE_INVALID: 'expected_date',
          PURCHASE_DUPLICATE_ITEM: 'lines',
        }
      )
    }
  })

  const listError = errors.lines?.message ?? errors.lines?.root?.message

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormAlert message={errors.root?.message} />
      <div className='grid gap-4 sm:grid-cols-3'>
        <FormField id='po-supplier' label='Supplier' required error={errors.supplier_id?.message}>
          <Controller
            control={control}
            name='supplier_id'
            render={({ field }) => (
              <SupplierPicker
                id='po-supplier'
                label='Supplier'
                value={field.value || undefined}
                invalid={Boolean(errors.supplier_id)}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
        <FormField id='po-order-date' label='Order date' error={errors.order_date?.message}>
          <Controller
            control={control}
            name='order_date'
            render={({ field }) => (
              <DatePicker
                id='po-order-date'
                value={field.value}
                onChange={(value: string) => field.onChange(value)}
                invalid={Boolean(errors.order_date)}
              />
            )}
          />
        </FormField>
        <FormField id='po-expected' label='Expected on' error={errors.expected_date?.message}>
          <Controller
            control={control}
            name='expected_date'
            render={({ field }) => (
              <DatePicker
                id='po-expected'
                value={field.value}
                onChange={(value: string) => field.onChange(value)}
                min={todayIso()}
                clearable
                placeholder='Not set'
                invalid={Boolean(errors.expected_date)}
              />
            )}
          />
        </FormField>
      </div>
      <fieldset className='grid gap-2'>
        <legend className='mb-1 text-xs font-semibold'>
          Items<span className='ml-0.5 text-destructive'>*</span>
        </legend>
        <ul className='grid gap-2'>
          {fields.fields.map((field, index) => {
            const lineErrors = errors.lines?.[index]
            const unit = lines[index]?.unit
            const amount =
              isDecimal(lines[index]?.quantity ?? '', 3) &&
              isDecimal(lines[index]?.unit_cost ?? '', 2)
                ? Number(lines[index].quantity) * Number(lines[index].unit_cost)
                : null
            return (
              <li
                key={field.id}
                className='grid gap-2 rounded-md border p-3 sm:grid-cols-[minmax(0,2fr)_1fr_1fr_auto] sm:items-start'
              >
                <FormField
                  id={`po-item-${index}`}
                  label='Item'
                  error={lineErrors?.stock_item_id?.message}
                >
                  <Controller
                    control={control}
                    name={`lines.${index}.stock_item_id`}
                    render={({ field: itemField }) => (
                      <StockItemPicker
                        id={`po-item-${index}`}
                        label='Item'
                        value={itemField.value || undefined}
                        invalid={Boolean(lineErrors?.stock_item_id)}
                        onChange={(value) => itemField.onChange(value ?? '')}
                        onPick={(item) => {
                          setValue(`lines.${index}.unit`, item?.unit ?? '')
                          if (item && !lines[index]?.unit_cost) {
                            setValue(`lines.${index}.unit_cost`, String(item.cost_per_unit))
                          }
                        }}
                      />
                    )}
                  />
                </FormField>
                <FormField
                  id={`po-qty-${index}`}
                  label={unit ? `Quantity (${unit})` : 'Quantity'}
                  error={lineErrors?.quantity?.message}
                >
                  <Input
                    id={`po-qty-${index}`}
                    inputMode='decimal'
                    aria-invalid={Boolean(lineErrors?.quantity)}
                    {...register(`lines.${index}.quantity`)}
                  />
                </FormField>
                <FormField
                  id={`po-cost-${index}`}
                  label='Unit cost'
                  hint={amount === null ? undefined : money(amount)}
                  error={lineErrors?.unit_cost?.message}
                >
                  <Input
                    id={`po-cost-${index}`}
                    inputMode='decimal'
                    aria-invalid={Boolean(lineErrors?.unit_cost)}
                    {...register(`lines.${index}.unit_cost`)}
                  />
                </FormField>
                <div className='flex justify-end sm:pt-[22px]'>
                  <IconButton
                    icon={<TrashIcon />}
                    aria-label='Remove item'
                    tooltip='Remove'
                    className='text-destructive hover:bg-destructive/10 hover:text-destructive'
                    disabled={fields.fields.length === 1}
                    onClick={() => fields.remove(index)}
                  />
                </div>
              </li>
            )
          })}
        </ul>
        {listError && (
          <p role='alert' className='text-xs font-medium text-destructive'>
            {listError}
          </p>
        )}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => fields.append(emptyLine())}
          >
            <PlusIcon />
            Add item
          </Button>
          <span className='tabular text-sm font-bold'>Total {money(total)}</span>
        </div>
      </fieldset>
      <FormField id='po-note' label='Note' error={errors.note?.message}>
        <Textarea
          id='po-note'
          rows={2}
          placeholder='Deliver before 8 AM'
          aria-invalid={Boolean(errors.note)}
          {...register('note')}
        />
      </FormField>
    </form>
  )
}
