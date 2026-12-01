import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { FormField } from '@/components/common/form-field'
import { SegmentedControl } from '@/components/common/segmented-control'
import { Input, Textarea } from '@/components/ui/input'
import {
  canteenSalesApi,
  useSalesCounters,
  useSalesMutation,
  useSalesSettings,
  type Diner,
  type OrderInput,
  type OrderPlaced,
  type PaymentMode,
  type MealSlot,
} from '../api-sales'
import {
  applyFormError,
  billFor,
  type CartLine,
  MAX_MONEY,
  MEAL_SLOT_OPTIONS,
  money,
  PAYMENT_MODE_OPTIONS,
} from '../labels-sales'
import { DinerPicker } from './orders-diner-picker'
import { OrdersMenuPicker } from './orders-menu-picker'
import { FormError } from './orders-parts'

const FORM_ID = 'canteen-order-form'

const base = z.object({
  customer_kind: z.enum(['diner', 'walk_in']),
  diner_id: z.string(),
  customer_name: z.string().trim().max(100, 'Use at most 100 characters'),
  slot: z.string(),
  counter_id: z.string(),
  payment_mode: z.string(),
  discount: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d+(\.\d{1,2})?$/.test(value), 'Use at most 2 decimals')
    .refine((value) => Number(value || 0) <= MAX_MONEY, 'Discount is too large'),
  note: z.string().trim().max(300, 'Use at most 300 characters'),
})

const schema = base.superRefine((values, context) => {
  if (values.customer_kind === 'diner' && !values.diner_id) {
    context.addIssue({ code: 'custom', path: ['diner_id'], message: 'Choose a diner' })
  }
})

type FormValues = z.infer<typeof schema>

const KINDS = [
  { value: 'diner', label: 'Enrolled diner' },
  { value: 'walk_in', label: 'Walk-in' },
]

const FIELDS = Object.keys(base.shape) as (keyof FormValues)[]

export function OrdersNewModal({
  open,
  onClose,
  onPlaced,
}: {
  open: boolean
  onClose: () => void
  onPlaced: (order: OrderPlaced) => void
}) {
  const place = useSalesMutation((input: OrderInput) => canteenSalesApi.placeOrder(input))
  return (
    <AppModal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title='New order'
      description='Pick the diner, add items, then place the order. A token is issued at once.'
      formId={FORM_ID}
      submitText='Place order'
      loading={place.isPending}
      size='xl'
    >
      {open && (
        <OrderForm
          onSubmit={async (input) => {
            const order = await place.mutateAsync(input)
            onPlaced(order)
            onClose()
          }}
        />
      )}
    </AppModal>
  )
}

function OrderForm({ onSubmit }: { onSubmit: (input: OrderInput) => Promise<void> }) {
  const [lines, setLines] = useState<CartLine[]>([])
  const [diner, setDiner] = useState<Diner | null>(null)
  const [linesError, setLinesError] = useState<string>()
  const settings = useSalesSettings().data
  const counters = useSalesCounters().data?.items ?? []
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
      customer_kind: 'diner',
      diner_id: '',
      customer_name: '',
      slot: '',
      counter_id: '',
      payment_mode: '',
      discount: '',
      note: '',
    },
  })
  const kind = useWatch({ control, name: 'customer_kind' })
  const discount = Number(useWatch({ control, name: 'discount' }) || 0)
  const paymentMode = useWatch({ control, name: 'payment_mode' })
  const walkInAllowed = settings?.allow_walk_in ?? true
  const kinds = walkInAllowed ? KINDS : KINDS.slice(0, 1)
  const bill = billFor(
    lines.map((line) => ({ unit_price: line.price, quantity: line.quantity })),
    settings?.tax_percent ?? 0,
    Number.isFinite(discount) ? discount : 0
  )
  const walletShort =
    paymentMode === 'wallet' && diner !== null && diner.wallet_balance < bill.total_amount
  const modeOptions = PAYMENT_MODE_OPTIONS.filter(
    (option) => kind === 'diner' || option.value !== 'wallet'
  )

  const submit = handleSubmit(async (values) => {
    if (!lines.length) {
      setLinesError('Add at least one item')
      return
    }
    setLinesError(undefined)
    try {
      await onSubmit({
        diner_id: values.customer_kind === 'diner' ? Number(values.diner_id) : undefined,
        customer_name:
          values.customer_kind === 'walk_in' && values.customer_name
            ? values.customer_name
            : undefined,
        slot: (values.slot || undefined) as MealSlot | undefined,
        counter_id: values.counter_id ? Number(values.counter_id) : undefined,
        items: lines.map((line) =>
          line.kind === 'item'
            ? { food_item_id: line.id, quantity: line.quantity }
            : { meal_id: line.id, quantity: line.quantity }
        ),
        payment_mode: (values.payment_mode || undefined) as PaymentMode | undefined,
        discount_amount: discount > 0 ? discount : undefined,
        note: values.note || undefined,
      })
    } catch (error) {
      applyFormError(error, setError, FIELDS, {
        DINER_NOT_ACTIVE: 'diner_id',
        DINER_NOT_FOUND: 'diner_id',
        CARD_NOT_ACTIVE: 'diner_id',
        SLOT_NOT_ALLOWED: 'slot',
        WALK_IN_NOT_ALLOWED: 'customer_name',
        COUNTER_NOT_FOUND: 'counter_id',
        WALLET_INSUFFICIENT: 'payment_mode',
        WALLET_NEEDS_DINER: 'payment_mode',
        WALLET_DISABLED: 'payment_mode',
        DAILY_LIMIT_EXCEEDED: 'payment_mode',
        ORDER_TOTAL_INVALID: 'discount',
      })
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-5'>
      <FormError message={errors.root?.message} />
      <div className='grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]'>
        <div className='grid min-w-0 content-start gap-3'>
          <OrdersMenuPicker lines={lines} onChange={setLines} />
          {linesError && (
            <p role='alert' className='text-xs font-medium text-destructive'>
              {linesError}
            </p>
          )}
        </div>
        <div className='grid min-w-0 content-start gap-4'>
          <Controller
            control={control}
            name='customer_kind'
            render={({ field }) => (
              <SegmentedControl
                label='Customer'
                value={field.value}
                options={kinds}
                onChange={(next) => {
                  field.onChange(next)
                  setValue('diner_id', '')
                  setDiner(null)
                  if (next === 'walk_in' && paymentMode === 'wallet') setValue('payment_mode', '')
                }}
              />
            )}
          />
          {kind === 'diner' ? (
            <FormField
              id='order-diner'
              label='Diner'
              required
              error={errors.diner_id?.message}
              hint={
                diner
                  ? `${diner.card_no} · balance ${money(diner.wallet_balance)}${diner.allergies ? ` · allergies: ${diner.allergies}` : ''}`
                  : 'Search by name, admission number or meal card number'
              }
            >
              <Controller
                control={control}
                name='diner_id'
                render={({ field }) => (
                  <DinerPicker
                    id='order-diner'
                    value={field.value || undefined}
                    invalid={Boolean(errors.diner_id)}
                    onChange={(value, picked) => {
                      field.onChange(value ?? '')
                      setDiner(picked ?? null)
                    }}
                  />
                )}
              />
            </FormField>
          ) : (
            <FormField
              id='order-customer'
              label='Customer name'
              error={errors.customer_name?.message}
              hint='Optional, shown on the bill'
            >
              <Input id='order-customer' placeholder='Visitor' {...register('customer_name')} />
            </FormField>
          )}
          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField id='order-slot' label='Meal slot' error={errors.slot?.message}>
              <Controller
                control={control}
                name='slot'
                render={({ field }) => (
                  <Combobox
                    id='order-slot'
                    label='Meal slot'
                    value={field.value || undefined}
                    options={MEAL_SLOT_OPTIONS}
                    allLabel='Automatic'
                    placeholder='Automatic'
                    highlightSelected={false}
                    invalid={Boolean(errors.slot)}
                    className='sm:w-full'
                    onChange={(value) => field.onChange(value ?? '')}
                  />
                )}
              />
            </FormField>
            <FormField id='order-counter' label='Counter' error={errors.counter_id?.message}>
              <Controller
                control={control}
                name='counter_id'
                render={({ field }) => (
                  <Combobox
                    id='order-counter'
                    label='Counter'
                    value={field.value || undefined}
                    options={counters.map((counter) => ({
                      value: String(counter.id),
                      label: counter.name,
                    }))}
                    allLabel='Any counter'
                    placeholder='Any counter'
                    highlightSelected={false}
                    invalid={Boolean(errors.counter_id)}
                    className='sm:w-full'
                    emptyText='No counters yet'
                    onChange={(value) => field.onChange(value ?? '')}
                  />
                )}
              />
            </FormField>
            <FormField
              id='order-payment'
              label='Payment'
              error={errors.payment_mode?.message}
              hint={
                walletShort
                  ? 'Wallet balance is lower than the bill'
                  : kind === 'walk_in'
                    ? 'Walk-ins cannot pay by wallet'
                    : undefined
              }
            >
              <Controller
                control={control}
                name='payment_mode'
                render={({ field }) => (
                  <Combobox
                    id='order-payment'
                    label='Payment'
                    value={field.value || undefined}
                    options={modeOptions}
                    allLabel='Pay later'
                    placeholder='Pay later'
                    highlightSelected={false}
                    invalid={Boolean(errors.payment_mode)}
                    className='sm:w-full'
                    onChange={(value) => field.onChange(value ?? '')}
                  />
                )}
              />
            </FormField>
            <FormField id='order-discount' label='Discount' error={errors.discount?.message}>
              <Input
                id='order-discount'
                inputMode='decimal'
                placeholder='0'
                aria-invalid={Boolean(errors.discount) || undefined}
                {...register('discount')}
              />
            </FormField>
          </div>
          <FormField id='order-note' label='Note' error={errors.note?.message}>
            <Textarea id='order-note' rows={2} placeholder='Less spicy' {...register('note')} />
          </FormField>
        </div>
      </div>

      <section aria-label='Bill preview' className='grid gap-1.5 rounded-lg border bg-muted/40 p-4'>
        {lines.length === 0 ? (
          <p className='text-sm text-muted-foreground'>No items added yet.</p>
        ) : (
          lines.map((line) => (
            <div key={line.key} className='flex items-center justify-between gap-3 text-sm'>
              <span className='min-w-0 truncate'>
                {line.quantity} × {line.name}
              </span>
              <span className='tabular shrink-0'>{money(line.price * line.quantity)}</span>
            </div>
          ))
        )}
        <div className='mt-1 grid gap-1 border-t pt-2 text-sm'>
          <BillRow label='Subtotal' value={bill.subtotal} />
          {bill.discount_amount > 0 && <BillRow label='Discount' value={-bill.discount_amount} />}
          <BillRow label={`Tax (${settings?.tax_percent ?? 0}%)`} value={bill.tax_amount} />
          <div className='flex items-center justify-between text-base font-extrabold'>
            <span>Total</span>
            <span className='tabular'>{money(bill.total_amount)}</span>
          </div>
        </div>
      </section>
    </form>
  )
}

function BillRow({ label, value }: { label: string; value: number }) {
  return (
    <div className='flex items-center justify-between text-muted-foreground'>
      <span>{label}</span>
      <span className='tabular'>{money(value)}</span>
    </div>
  )
}
