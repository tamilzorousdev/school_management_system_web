import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AppModal } from '@/components/common/app-modal'
import { alerts } from '@/lib/alerts'
import { canteenSalesApi, useSalesMutation, type Diner, type DinerUpdate } from '../api-sales'
import { applyFormError } from '../labels-sales'
import {
  DINER_FIELD_NAMES,
  dinerFieldDefaults,
  dinerFieldsSchema,
  toDinerUpdate,
  type DinerFieldValues,
} from './diners-form'
import { DinerFields } from './diners-form-fields'
import { FormError } from './orders-parts'

const FORM_ID = 'canteen-diner-edit-form'

export function DinersEditModal({ diner, onClose }: { diner: Diner | null; onClose: () => void }) {
  const update = useSalesMutation((input: { id: number; body: DinerUpdate }) =>
    canteenSalesApi.updateDiner(input.id, input.body)
  )
  return (
    <AppModal
      open={Boolean(diner)}
      onOpenChange={(next) => !next && onClose()}
      title={diner ? `Edit ${diner.person.name}` : 'Edit diner'}
      description={diner ? `Meal card ${diner.card_no}` : undefined}
      formId={FORM_ID}
      loading={update.isPending}
      size='lg'
    >
      {diner && (
        <EditForm
          diner={diner}
          onSubmit={async (body) => {
            await update.mutateAsync({ id: diner.id, body })
            alerts.success('Diner saved')
            onClose()
          }}
        />
      )}
    </AppModal>
  )
}

function EditForm({
  diner,
  onSubmit,
}: {
  diner: Diner
  onSubmit: (body: DinerUpdate) => Promise<void>
}) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DinerFieldValues>({
    resolver: zodResolver(dinerFieldsSchema),
    defaultValues: dinerFieldDefaults(diner),
  })
  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(toDinerUpdate(values))
    } catch (error) {
      applyFormError(error, setError, DINER_FIELD_NAMES)
    }
  })
  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-5'>
      <FormError message={errors.root?.message} />
      <DinerFields control={control} register={register} errors={errors} idPrefix='diner-edit' />
    </form>
  )
}
