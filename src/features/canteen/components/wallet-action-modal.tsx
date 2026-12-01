import { useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { FormField } from '@/components/common/form-field'
import { Input } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { canteenSalesApi, useSalesMutation, type TopupMode, type WalletResult } from '../api-sales'
import { applyFormError, MAX_MONEY, money, TOPUP_MODE_OPTIONS } from '../labels-sales'
import { DinerPicker } from './orders-diner-picker'
import { FormError } from './orders-parts'

export type WalletActionKind = 'topup' | 'refund' | 'adjustment'

export interface WalletActionTarget {
  kind: WalletActionKind
  diner?: { id: number; name: string; card_no: string; balance?: number }
}

const FORM_ID = 'canteen-wallet-form'

const COPY: Record<
  WalletActionKind,
  { title: string; description: string; submit: string; done: string }
> = {
  topup: {
    title: 'Top up wallet',
    description: 'Add an advance payment to a diner wallet.',
    submit: 'Add money',
    done: 'Wallet topped up',
  },
  refund: {
    title: 'Refund to wallet',
    description: 'Give an amount back to the diner wallet.',
    submit: 'Refund',
    done: 'Refunded to wallet',
  },
  adjustment: {
    title: 'Adjust wallet',
    description: 'Correct the balance with a signed amount. A note is required.',
    submit: 'Apply adjustment',
    done: 'Wallet adjusted',
  },
}

const schema = z.object({
  diner_id: z.string().min(1, 'Choose a diner'),
  amount: z.string().trim().min(1, 'Enter the amount'),
  mode: z.string(),
  reference: z.string().trim().max(60, 'Use at most 60 characters'),
  note: z.string().trim().max(200, 'Use at most 200 characters'),
})

type FormValues = z.infer<typeof schema>

const FIELDS = Object.keys(schema.shape) as (keyof FormValues)[]

export function WalletActionModal({
  target,
  onClose,
}: {
  target: WalletActionTarget | null
  onClose: () => void
}) {
  const topup = useSalesMutation(canteenSalesApi.topup)
  const refund = useSalesMutation(canteenSalesApi.walletRefund)
  const adjust = useSalesMutation(canteenSalesApi.adjustment)
  const kind = target?.kind ?? 'topup'
  const copy = COPY[kind]
  const pending = topup.isPending || refund.isPending || adjust.isPending

  const run = async (values: FormValues): Promise<WalletResult> => {
    const diner_id = Number(values.diner_id)
    const amount = Number(values.amount)
    const note = values.note || undefined
    if (kind === 'topup') {
      return topup.mutateAsync({
        diner_id,
        amount,
        mode: values.mode as TopupMode,
        reference: values.reference || undefined,
        note,
      })
    }
    if (kind === 'refund') return refund.mutateAsync({ diner_id, amount, note })
    return adjust.mutateAsync({ diner_id, amount, note: values.note })
  }

  return (
    <AppModal
      open={Boolean(target)}
      onOpenChange={(next) => !next && onClose()}
      title={copy.title}
      description={copy.description}
      formId={FORM_ID}
      submitText={copy.submit}
      loading={pending}
      size='sm'
    >
      {target && (
        <WalletForm
          key={`${target.kind}-${target.diner?.id ?? 'any'}`}
          target={target}
          onSubmit={async (values) => {
            const result = await run(values)
            alerts.success(copy.done, {
              description: `New balance ${money(result.wallet_balance)}`,
            })
            onClose()
          }}
        />
      )}
    </AppModal>
  )
}

function WalletForm({
  target,
  onSubmit,
}: {
  target: WalletActionTarget
  onSubmit: (values: FormValues) => Promise<void>
}) {
  const { kind, diner } = target
  const formSchema = useMemo(
    () =>
      schema.superRefine((values, context) => {
        const text = values.amount
        const pattern = kind === 'adjustment' ? /^-?\d+(\.\d{1,2})?$/ : /^\d+(\.\d{1,2})?$/
        const number = Number(text)
        const issue = (message: string) =>
          context.addIssue({ code: 'custom', path: ['amount'], message })
        if (!pattern.test(text)) return issue('Use a number with at most 2 decimals')
        if (number === 0) return issue('Enter more than 0')
        if (Math.abs(number) > MAX_MONEY) return issue(`Enter up to ${money(MAX_MONEY)}`)
        if (kind === 'topup' && !values.mode) {
          context.addIssue({ code: 'custom', path: ['mode'], message: 'Choose how it was paid' })
        }
        if (kind === 'adjustment' && !values.note) {
          context.addIssue({ code: 'custom', path: ['note'], message: 'A note is required' })
        }
      }),
    [kind]
  )
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      diner_id: diner ? String(diner.id) : '',
      amount: '',
      mode: kind === 'topup' ? 'cash' : '',
      reference: '',
      note: '',
    },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      applyFormError(error, setError, FIELDS, {
        DINER_NOT_FOUND: 'diner_id',
        DINER_NOT_ACTIVE: 'diner_id',
        WALLET_NEEDS_DINER: 'diner_id',
        WALLET_AMOUNT_INVALID: 'amount',
        WALLET_INSUFFICIENT: 'amount',
        WALLET_NOTE_REQUIRED: 'note',
        WALLET_DISABLED: 'amount',
      })
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormError message={errors.root?.message} />
      <FormField
        id='wallet-diner'
        label='Diner'
        required
        error={errors.diner_id?.message}
        hint={diner?.balance !== undefined ? `Balance ${money(diner.balance)}` : undefined}
      >
        <Controller
          control={control}
          name='diner_id'
          render={({ field }) => (
            <DinerPicker
              id='wallet-diner'
              value={field.value || undefined}
              invalid={Boolean(errors.diner_id)}
              initial={
                diner ? { value: String(diner.id), label: diner.name, hint: diner.card_no } : null
              }
              onChange={(value) => field.onChange(value ?? '')}
            />
          )}
        />
      </FormField>
      <FormField
        id='wallet-amount'
        label={kind === 'adjustment' ? 'Amount (use - to deduct)' : 'Amount'}
        required
        error={errors.amount?.message}
      >
        <Input
          id='wallet-amount'
          inputMode='decimal'
          placeholder={kind === 'adjustment' ? '-20' : '200'}
          aria-invalid={Boolean(errors.amount) || undefined}
          {...register('amount')}
        />
      </FormField>
      {kind === 'topup' && (
        <>
          <FormField id='wallet-mode' label='Paid by' required error={errors.mode?.message}>
            <Controller
              control={control}
              name='mode'
              render={({ field }) => (
                <Combobox
                  id='wallet-mode'
                  label='Paid by'
                  value={field.value || undefined}
                  options={TOPUP_MODE_OPTIONS}
                  placeholder='Choose mode'
                  highlightSelected={false}
                  invalid={Boolean(errors.mode)}
                  className='sm:w-full'
                  onChange={(value) => field.onChange(value ?? '')}
                />
              )}
            />
          </FormField>
          <FormField id='wallet-reference' label='Reference' error={errors.reference?.message}>
            <Input id='wallet-reference' placeholder='UPI-8841' {...register('reference')} />
          </FormField>
        </>
      )}
      <FormField
        id='wallet-note'
        label='Note'
        required={kind === 'adjustment'}
        error={errors.note?.message}
      >
        <Input
          id='wallet-note'
          placeholder={
            kind === 'adjustment'
              ? 'Correction of duplicate top-up'
              : kind === 'refund'
                ? 'Overcharged'
                : 'Monthly advance'
          }
          aria-invalid={Boolean(errors.note) || undefined}
          {...register('note')}
        />
      </FormField>
    </form>
  )
}
