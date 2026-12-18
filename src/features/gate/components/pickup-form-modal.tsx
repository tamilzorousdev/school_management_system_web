import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox, type ComboboxOption } from '@/components/common/combobox'
import { FormField } from '@/components/common/form-field'
import { Input } from '@/components/ui/input'
import { today } from '@/features/attendance/labels'
import { applyFieldErrors } from '@/features/maintenance/helpers'
import { FileField, FormAlert, type AttachedFile } from '@/features/maintenance/components/shared'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import {
  gateApi,
  useGateMutation,
  useGateStudents,
  type AuthorisedPickup,
  type AuthorisedPickupInput,
} from '../api'

const FORM_ID = 'gate-pickup-form'

const createSchema = (needsStudent: boolean) =>
  z.object({
    student_id: needsStudent ? z.string().min(1, 'Choose the student') : z.string(),
    name: z
      .string()
      .trim()
      .min(2, 'Enter the name, 2 to 80 letters')
      .max(80, 'Enter the name, 2 to 80 letters'),
    relation: z
      .string()
      .trim()
      .min(2, 'Enter how they are related, like Grandfather')
      .max(40, 'Relation must be 40 characters or less'),
    mobile: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number'),
    valid_until: z.string(),
  })

type FormValues = z.infer<ReturnType<typeof createSchema>>
const FIELDS: (keyof FormValues)[] = ['student_id', 'name', 'relation', 'mobile', 'valid_until']

interface PickupFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  studentId?: number
  studentName: string
  pickup: AuthorisedPickup | null
  onStudentSelected?: (studentId: number) => void
}

export function PickupFormModal({
  open,
  onOpenChange,
  studentId,
  studentName,
  pickup,
  onStudentSelected,
}: PickupFormModalProps) {
  const save = useGateMutation(
    ({ targetStudentId, input }: { targetStudentId?: number; input: AuthorisedPickupInput }) => {
      if (pickup) return gateApi.updatePickup(pickup.id, input)
      if (!targetStudentId) return Promise.reject(new Error('Choose the student'))
      return gateApi.addPickup(targetStudentId, input)
    }
  )
  const [uploading, setUploading] = useState(false)
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={pickup ? 'Edit pickup person' : 'Add pickup person'}
      description={
        studentId || pickup
          ? `Someone other than a parent who may pick up ${studentName}. The gate sees their photo.`
          : 'Choose the student and enter who may pick them up. The gate sees their photo.'
      }
      formId={FORM_ID}
      submitText={pickup ? 'Save changes' : 'Add person'}
      loading={save.isPending || uploading}
    >
      {open && (
        <PickupForm
          key={`${pickup?.id ?? 'new'}-${studentId ?? 'none'}`}
          studentId={studentId}
          pickup={pickup}
          onUploadingChange={setUploading}
          onSubmit={async (targetStudentId, input) => {
            await save.mutateAsync({ targetStudentId, input })
            if (!pickup && targetStudentId && !studentId) onStudentSelected?.(targetStudentId)
            alerts.success(pickup ? 'Pickup person updated' : 'Pickup person added')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function PickupForm({
  studentId,
  pickup,
  onUploadingChange,
  onSubmit,
}: {
  studentId?: number
  pickup: AuthorisedPickup | null
  onUploadingChange: (uploading: boolean) => void
  onSubmit: (targetStudentId: number | undefined, input: AuthorisedPickupInput) => Promise<void>
}) {
  const needsStudent = !pickup && !studentId
  const [query, setQuery] = useState('')
  const debounced = useDebouncedValue(query)
  const students = useGateStudents(debounced)
  const [pickedOption, setPickedOption] = useState<ComboboxOption | null>(null)
  const [photo, setPhoto] = useState<AttachedFile | null>(pickup?.photo ?? null)
  const [photoError, setPhotoError] = useState('')
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createSchema(needsStudent)),
    defaultValues: {
      student_id: studentId ? String(studentId) : '',
      name: pickup?.name ?? '',
      relation: pickup?.relation ?? '',
      mobile: pickup?.mobile ?? '',
      valid_until: pickup?.valid_until ?? '',
    },
  })

  const loaded: ComboboxOption[] = (students.data ?? []).map((item) => ({
    value: String(item.student.id),
    label: item.student.name,
    hint: [item.student.class_section, item.student.admission_no].filter(Boolean).join(' · '),
  }))
  const studentOptions =
    pickedOption && !loaded.some((option) => option.value === pickedOption.value)
      ? [pickedOption, ...loaded]
      : loaded

  const submit = handleSubmit(async (values) => {
    const targetStudentId = studentId ?? (values.student_id ? Number(values.student_id) : undefined)
    const clear = pickup ? null : undefined
    try {
      await onSubmit(targetStudentId, {
        name: values.name,
        relation: values.relation,
        mobile: values.mobile,
        photo_file_id: photo ? photo.id : clear,
        valid_until: values.valid_until || clear,
      })
    } catch (error) {
      const apiError = toApiError(error)
      const mapped = applyFieldErrors(apiError, FIELDS, setError, {
        photo_file_id: setPhotoError,
      })
      if (!mapped) setError('root', { message: apiError.message })
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4 sm:grid-cols-2'>
      <FormAlert message={errors.root?.message} />
      {needsStudent && (
        <FormField
          id='pickup-modal-student'
          label='Student'
          required
          error={errors.student_id?.message}
          hint='Type 2 or more letters of the name, admission number or class like 5A'
          className='sm:col-span-2'
        >
          <Controller
            control={control}
            name='student_id'
            render={({ field }) => (
              <Combobox
                id='pickup-modal-student'
                label='Student'
                value={field.value || undefined}
                options={studentOptions}
                onSearch={setQuery}
                placeholder='Search name, admission number or class'
                searchPlaceholder='Search students'
                emptyText={
                  debounced.trim().length < 2
                    ? 'Type 2 or more letters'
                    : students.isFetching
                      ? 'Searching…'
                      : 'No students found'
                }
                highlightSelected={false}
                className='sm:w-full'
                invalid={Boolean(errors.student_id)}
                onChange={(value) => {
                  field.onChange(value ?? '')
                  setPickedOption(studentOptions.find((item) => item.value === value) ?? null)
                }}
              />
            )}
          />
        </FormField>
      )}
      <FormField id='pickup-name' label='Name' required error={errors.name?.message}>
        <Input
          id='pickup-name'
          maxLength={80}
          placeholder='Murugan S'
          aria-invalid={Boolean(errors.name) || undefined}
          {...register('name')}
        />
      </FormField>
      <FormField id='pickup-relation' label='Relation' required error={errors.relation?.message}>
        <Input
          id='pickup-relation'
          maxLength={40}
          placeholder='Grandfather'
          aria-invalid={Boolean(errors.relation) || undefined}
          {...register('relation')}
        />
      </FormField>
      <FormField id='pickup-mobile' label='Mobile' required error={errors.mobile?.message}>
        <Input
          id='pickup-mobile'
          inputMode='numeric'
          maxLength={10}
          placeholder='9876500022'
          aria-invalid={Boolean(errors.mobile) || undefined}
          {...register('mobile')}
        />
      </FormField>
      <FormField
        id='pickup-valid-until'
        label='Valid until'
        error={errors.valid_until?.message}
        hint='Leave empty for no end date'
      >
        <Controller
          control={control}
          name='valid_until'
          render={({ field }) => (
            <Input
              id='pickup-valid-until'
              type='date'
              min={today()}
              aria-invalid={Boolean(errors.valid_until) || undefined}
              value={field.value}
              onChange={(event) => field.onChange(event.target.value)}
            />
          )}
        />
      </FormField>
      <FileField
        id='pickup-photo'
        label='Photo'
        purpose='gate_pickup_photo'
        file={photo}
        onChange={setPhoto}
        onUploadingChange={onUploadingChange}
        error={photoError}
        onError={setPhotoError}
        photoOnly
        className='sm:col-span-2'
      />
    </form>
  )
}
