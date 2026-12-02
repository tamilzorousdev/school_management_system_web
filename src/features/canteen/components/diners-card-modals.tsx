import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { FormField } from '@/components/common/form-field'
import { Input } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { canteenSalesApi, useSalesMutation, type Diner } from '../api-sales'
import { applyFormError, errorMessage } from '../labels-sales'
import { FormError } from './orders-parts'

const FORM_ID = 'canteen-block-card-form'

const schema = z.object({
  reason: z.string().trim().min(1, 'Give a reason').max(200, 'Use at most 200 characters'),
  card_status: z.enum(['blocked', 'lost']),
})

type FormValues = z.infer<typeof schema>

const KINDS = [
  { value: 'blocked', label: 'Blocked' },
  { value: 'lost', label: 'Lost' },
]

export function BlockCardModal({ diner, onClose }: { diner: Diner | null; onClose: () => void }) {
  const block = useSalesMutation((input: { id: number } & FormValues) =>
    canteenSalesApi.blockCard(input.id, { reason: input.reason, card_status: input.card_status })
  )
  return (
    <AppModal
      open={Boolean(diner)}
      onOpenChange={(next) => !next && onClose()}
      title='Block meal card'
      description={
        diner
          ? `${diner.person.name} · ${diner.card_no} will stop working at the counter.`
          : undefined
      }
      formId={FORM_ID}
      submitText='Block card'
      loading={block.isPending}
      size='sm'
    >
      {diner && (
        <BlockForm
          onSubmit={async (values) => {
            await block.mutateAsync({ id: diner.id, ...values })
            alerts.success('Meal card blocked')
            onClose()
          }}
        />
      )}
    </AppModal>
  )
}

function BlockForm({ onSubmit }: { onSubmit: (values: FormValues) => Promise<void> }) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { reason: '', card_status: 'blocked' },
  })
  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      applyFormError(error, setError, ['reason', 'card_status'])
    }
  })
  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormError message={errors.root?.message} />
      <FormField id='block-kind' label='Mark the card as' error={errors.card_status?.message}>
        <Controller
          control={control}
          name='card_status'
          render={({ field }) => (
            <Combobox
              id='block-kind'
              label='Card status'
              value={field.value}
              options={KINDS}
              placeholder='Choose'
              highlightSelected={false}
              className='sm:w-full'
              onChange={(value) => field.onChange(value ?? 'blocked')}
            />
          )}
        />
      </FormField>
      <FormField id='block-reason' label='Reason' required error={errors.reason?.message}>
        <Input
          id='block-reason'
          placeholder='Card lost'
          aria-invalid={Boolean(errors.reason) || undefined}
          {...register('reason')}
        />
      </FormField>
    </form>
  )
}

export function ReplaceCardDialog({
  diner,
  onClose,
}: {
  diner: Diner | null
  onClose: () => void
}) {
  const replace = useSalesMutation((id: number) => canteenSalesApi.replaceCard(id))
  return (
    <ConfirmDialog
      open={Boolean(diner)}
      onOpenChange={(next) => !next && onClose()}
      title='Issue a new meal card?'
      description={
        diner
          ? `${diner.person.name} gets a new card number. ${diner.card_no} stops working at once.`
          : ''
      }
      confirmText='Issue new card'
      loading={replace.isPending}
      onConfirm={async () => {
        if (!diner) return
        try {
          const result = await replace.mutateAsync(diner.id)
          alerts.success('Meal card replaced', { description: `New card ${result.card_no}` })
          onClose()
        } catch (error) {
          alerts.error(errorMessage(error))
        }
      }}
    />
  )
}

export function UnblockCardDialog({
  diner,
  onClose,
}: {
  diner: Diner | null
  onClose: () => void
}) {
  const unblock = useSalesMutation((id: number) => canteenSalesApi.unblockCard(id))
  return (
    <ConfirmDialog
      open={Boolean(diner)}
      onOpenChange={(next) => !next && onClose()}
      title='Unblock this meal card?'
      description={diner ? `${diner.card_no} will work at the counter again.` : ''}
      confirmText='Unblock card'
      loading={unblock.isPending}
      onConfirm={async () => {
        if (!diner) return
        try {
          await unblock.mutateAsync(diner.id)
          alerts.success('Meal card unblocked')
          onClose()
        } catch (error) {
          alerts.error(errorMessage(error))
        }
      }}
    />
  )
}
