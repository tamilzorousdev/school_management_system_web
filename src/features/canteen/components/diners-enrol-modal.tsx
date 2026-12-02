import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { FormField } from '@/components/common/form-field'
import { SegmentedControl } from '@/components/common/segmented-control'
import { alerts } from '@/lib/alerts'
import {
  canteenSalesApi,
  useSalesMutation,
  type DinerDetail,
  type DinerInput,
  type DinerType,
} from '../api-sales'
import { applyFormError, DINER_TYPE_OPTIONS } from '../labels-sales'
import {
  DINER_FIELD_NAMES,
  dinerFieldDefaults,
  dinerFieldsShape,
  toDinerInput,
} from './diners-form'
import { DinerFields } from './diners-form-fields'
import { DinersPersonPicker } from './diners-person-picker'
import { FormError } from './orders-parts'

const FORM_ID = 'canteen-enrol-form'

const schema = z
  .object({
    ...dinerFieldsShape,
    person_type: z.enum(['student', 'staff']),
    person_id: z.string(),
  })
  .superRefine((values, context) => {
    if (!values.person_id) {
      context.addIssue({
        code: 'custom',
        path: ['person_id'],
        message: values.person_type === 'student' ? 'Choose a student' : 'Choose a staff member',
      })
    }
  })

type FormValues = z.infer<typeof schema>

const FIELDS = [...DINER_FIELD_NAMES, 'person_type', 'person_id'] as (keyof FormValues)[]

export function DinersEnrolModal({
  open,
  onClose,
  onEnrolled,
}: {
  open: boolean
  onClose: () => void
  onEnrolled: (diner: DinerDetail) => void
}) {
  const enrol = useSalesMutation((input: DinerInput) => canteenSalesApi.enrol(input))
  return (
    <AppModal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title='Enrol a diner'
      description='Enrol a student or staff member for canteen meals. A meal card is issued at once.'
      formId={FORM_ID}
      submitText='Enrol diner'
      loading={enrol.isPending}
      size='lg'
    >
      {open && (
        <EnrolForm
          onSubmit={async (input) => {
            const diner = await enrol.mutateAsync(input)
            alerts.success(`${diner.person.name} enrolled`, {
              description: `Meal card ${diner.card_no}`,
            })
            onClose()
            onEnrolled(diner)
          }}
        />
      )}
    </AppModal>
  )
}

function EnrolForm({ onSubmit }: { onSubmit: (input: DinerInput) => Promise<void> }) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { ...dinerFieldDefaults(), person_type: 'student', person_id: '' },
  })
  const personType = useWatch({ control, name: 'person_type' })

  const submit = handleSubmit(async (values) => {
    const id = Number(values.person_id)
    try {
      await onSubmit(
        toDinerInput(values, {
          person_type: values.person_type,
          student_id: values.person_type === 'student' ? id : undefined,
          staff_id: values.person_type === 'staff' ? id : undefined,
        })
      )
    } catch (error) {
      applyFormError(error, setError, FIELDS, {
        DINER_EXISTS: 'person_id',
        STUDENT_NOT_FOUND: 'person_id',
        STAFF_NOT_FOUND: 'person_id',
      })
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-5'>
      <FormError message={errors.root?.message} />
      <div className='grid gap-4'>
        <Controller
          control={control}
          name='person_type'
          render={({ field }) => (
            <SegmentedControl
              label='Person type'
              value={field.value}
              options={DINER_TYPE_OPTIONS as { value: DinerType; label: string }[]}
              onChange={(next) => {
                field.onChange(next)
                setValue('person_id', '')
              }}
            />
          )}
        />
        <FormField
          id='enrol-person'
          label={personType === 'student' ? 'Student' : 'Staff member'}
          required
          error={errors.person_id?.message}
        >
          <Controller
            control={control}
            name='person_id'
            render={({ field }) => (
              <DinersPersonPicker
                key={personType}
                id='enrol-person'
                personType={personType}
                value={field.value || undefined}
                invalid={Boolean(errors.person_id)}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
      </div>
      <DinerFields
        control={control as never}
        register={register as never}
        errors={errors}
        idPrefix='enrol'
      />
    </form>
  )
}
