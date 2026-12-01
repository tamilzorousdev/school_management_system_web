import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { FormField } from '@/components/common/form-field'
import { Input } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { canteenSupplyApi, useSupplyMutation, type KitchenBatch } from '../api-supply'
import { mapApiError } from '../labels-supply'
import { FormAlert } from './supply-shared'

const FORM_ID = 'canteen-batch-complete-form'

const schema = z.object({
  prepared_quantity: z
    .string()
    .trim()
    .refine(
      (value) => /^\d+$/.test(value) && Number(value) <= 100000,
      'Enter the whole portions cooked'
    ),
})

type FormValues = z.infer<typeof schema>

export function BatchCompleteModal({
  batch,
  onClose,
}: {
  batch: KitchenBatch | null
  onClose: () => void
}) {
  const complete = useSupplyMutation((quantity: number) =>
    canteenSupplyApi.completeBatch(batch!.id, quantity)
  )
  return (
    <AppModal
      open={Boolean(batch)}
      onOpenChange={(open) => !open && onClose()}
      title='Complete batch'
      description={
        batch
          ? `${batch.food_item_name}: planned ${batch.planned_quantity} portions. Recipe ingredients are deducted from stock.`
          : ''
      }
      formId={FORM_ID}
      submitText='Complete batch'
      loading={complete.isPending}
      size='sm'
    >
      {batch && (
        <CompleteForm
          planned={batch.planned_quantity}
          onSubmit={async (values) => {
            await complete.mutateAsync(Number(values.prepared_quantity))
            alerts.success('Batch completed', { description: batch.food_item_name })
            onClose()
          }}
        />
      )}
    </AppModal>
  )
}

function CompleteForm({
  planned,
  onSubmit,
}: {
  planned: number
  onSubmit: (values: FormValues) => Promise<void>
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { prepared_quantity: String(planned) },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      mapApiError(error, setError, ['prepared_quantity'])
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormAlert message={errors.root?.message} />
      <FormField
        id='complete-qty'
        label='Portions cooked'
        required
        error={errors.prepared_quantity?.message}
      >
        <Input
          id='complete-qty'
          inputMode='numeric'
          autoFocus
          aria-invalid={Boolean(errors.prepared_quantity)}
          {...register('prepared_quantity')}
        />
      </FormField>
    </form>
  )
}
