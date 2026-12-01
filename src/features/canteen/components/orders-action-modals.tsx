import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { FormField } from '@/components/common/form-field'
import { Input } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { canteenSalesApi, useSalesMutation, type Order, type PaymentMode } from '../api-sales'
import { applyFormError, money, PAYMENT_MODE_OPTIONS } from '../labels-sales'
import { FormError } from './orders-parts'

const reasonSchema = z.object({
  reason: z.string().trim().min(1, 'Give a reason').max(200, 'Use at most 200 characters'),
})
type ReasonValues = z.infer<typeof reasonSchema>

function ReasonForm({
  formId,
  label,
  placeholder,
  onSubmit,
}: {
  formId: string
  label: string
  placeholder: string
  onSubmit: (reason: string) => Promise<void>
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ReasonValues>({ resolver: zodResolver(reasonSchema), defaultValues: { reason: '' } })
  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values.reason)
    } catch (error) {
      applyFormError(error, setError, ['reason'], {
        CANCEL_REASON_REQUIRED: 'reason',
      })
    }
  })
  return (
    <form id={formId} onSubmit={submit} noValidate className='grid gap-4'>
      <FormError message={errors.root?.message} />
      <FormField id={`${formId}-reason`} label={label} required error={errors.reason?.message}>
        <Input
          id={`${formId}-reason`}
          placeholder={placeholder}
          aria-invalid={Boolean(errors.reason) || undefined}
          {...register('reason')}
        />
      </FormField>
    </form>
  )
}

export function CancelOrderModal({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const cancel = useSalesMutation((input: { id: number; reason: string }) =>
    canteenSalesApi.changeStatus(input.id, { status: 'cancelled', reason: input.reason })
  )
  return (
    <AppModal
      open={Boolean(order)}
      onOpenChange={(next) => !next && onClose()}
      title={order ? `Cancel order ${order.token_label}` : 'Cancel order'}
      description='Menu quantities go back to the menu, and a paid order is refunded.'
      formId='canteen-cancel-form'
      submitText='Cancel order'
      cancelText='Keep order'
      loading={cancel.isPending}
      size='sm'
    >
      {order && (
        <ReasonForm
          formId='canteen-cancel-form'
          label='Reason'
          placeholder='Customer left'
          onSubmit={async (reason) => {
            await cancel.mutateAsync({ id: order.id, reason })
            alerts.success(`Order ${order.token_label} cancelled`)
            onClose()
          }}
        />
      )}
    </AppModal>
  )
}

export function RefundOrderModal({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const refund = useSalesMutation((input: { id: number; reason: string }) =>
    canteenSalesApi.refundOrder(input.id, input.reason)
  )
  return (
    <AppModal
      open={Boolean(order)}
      onOpenChange={(next) => !next && onClose()}
      title={order ? `Refund order ${order.token_label}` : 'Refund order'}
      description={
        order
          ? `${money(order.paid_amount)} goes back to the wallet, or is logged as a cash-out.`
          : undefined
      }
      formId='canteen-refund-form'
      submitText='Refund order'
      loading={refund.isPending}
      size='sm'
    >
      {order && (
        <ReasonForm
          formId='canteen-refund-form'
          label='Reason'
          placeholder='Wrong item served'
          onSubmit={async (reason) => {
            await refund.mutateAsync({ id: order.id, reason })
            alerts.success(`Order ${order.token_label} refunded`)
            onClose()
          }}
        />
      )}
    </AppModal>
  )
}

const paySchema = z.object({
  mode: z.string().min(1, 'Choose how it is paid'),
  reference: z.string().trim().max(60, 'Use at most 60 characters'),
})
type PayValues = z.infer<typeof paySchema>

export function PayOrderModal({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const pay = useSalesMutation((input: { id: number; mode: PaymentMode; reference?: string }) =>
    canteenSalesApi.pay(input.id, { mode: input.mode, reference: input.reference })
  )
  return (
    <AppModal
      open={Boolean(order)}
      onOpenChange={(next) => !next && onClose()}
      title={order ? `Pay order ${order.token_label}` : 'Pay order'}
      description={order ? `Total to collect: ${money(order.total_amount)}` : undefined}
      formId='canteen-pay-form'
      submitText='Receive payment'
      loading={pay.isPending}
      size='sm'
    >
      {order && (
        <PayForm
          order={order}
          onSubmit={async (mode, reference) => {
            await pay.mutateAsync({ id: order.id, mode, reference })
            alerts.success(`Payment received for ${order.token_label}`)
            onClose()
          }}
        />
      )}
    </AppModal>
  )
}

function PayForm({
  order,
  onSubmit,
}: {
  order: Order
  onSubmit: (mode: PaymentMode, reference?: string) => Promise<void>
}) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PayValues>({
    resolver: zodResolver(paySchema),
    defaultValues: { mode: order.diner_id ? 'wallet' : 'cash', reference: '' },
  })
  const options = PAYMENT_MODE_OPTIONS.filter(
    (option) => order.diner_id !== null || option.value !== 'wallet'
  )
  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values.mode as PaymentMode, values.reference || undefined)
    } catch (error) {
      applyFormError(error, setError, ['mode', 'reference'], {
        WALLET_INSUFFICIENT: 'mode',
        WALLET_NEEDS_DINER: 'mode',
        WALLET_DISABLED: 'mode',
        DAILY_LIMIT_EXCEEDED: 'mode',
        PAYMENT_AMOUNT_MISMATCH: 'mode',
      })
    }
  })
  return (
    <form id='canteen-pay-form' onSubmit={submit} noValidate className='grid gap-4'>
      <FormError message={errors.root?.message} />
      <FormField id='pay-mode' label='Payment mode' required error={errors.mode?.message}>
        <Controller
          control={control}
          name='mode'
          render={({ field }) => (
            <Combobox
              id='pay-mode'
              label='Payment mode'
              value={field.value || undefined}
              options={options}
              placeholder='Choose mode'
              highlightSelected={false}
              invalid={Boolean(errors.mode)}
              className='sm:w-full'
              onChange={(value) => field.onChange(value ?? '')}
            />
          )}
        />
      </FormField>
      <FormField
        id='pay-reference'
        label='Reference'
        error={errors.reference?.message}
        hint='UPI or card slip number, optional'
      >
        <Input id='pay-reference' placeholder='UPI-9921' {...register('reference')} />
      </FormField>
    </form>
  )
}
