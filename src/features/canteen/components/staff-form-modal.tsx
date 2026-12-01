import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { DatePicker } from '@/components/common/date-picker'
import { FormField } from '@/components/common/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { FormAlert } from '@/features/hostel/components/leave-form-parts'
import { applyApiError, MOBILE_PATTERN } from '@/features/hostel/components/leave-helpers'
import {
  canteenPeopleApi,
  CANTEEN_STAFF_ROLES,
  CANTEEN_STAFF_STATUSES,
  useCanteenPeopleMutation,
  type CanteenStaff,
  type CanteenStaffRole,
  type CanteenStaffStatus,
} from '../api-people'
import { labelOptions, STAFF_ROLE, STAFF_STATUS, toneOptions } from '../labels-people'
import { StaffLinkPicker } from './staff-link-picker'

const FORM_ID = 'canteen-staff-form'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter the name (2 characters or more)').max(100),
  mobile: z
    .string()
    .trim()
    .refine(
      (value) => !value || MOBILE_PATTERN.test(value),
      'Enter a valid 10-digit mobile number'
    ),
  role: z.enum(CANTEEN_STAFF_ROLES, { message: 'Choose a role' }),
  status: z.enum(CANTEEN_STAFF_STATUSES),
  staff_id: z.string(),
  joined_on: z.string(),
  daily_wage: z
    .string()
    .trim()
    .refine(
      (value) => !value || (Number.isFinite(Number(value)) && Number(value) >= 0),
      'Enter a wage of 0 or more'
    ),
  address: z.string().trim().max(300, 'Keep the address to 300 characters'),
})

type FormValues = z.infer<typeof schema>

const FIELDS = [
  'name',
  'mobile',
  'role',
  'status',
  'staff_id',
  'joined_on',
  'daily_wage',
  'address',
] as const

export function StaffFormModal({
  staff,
  onClose,
}: {
  staff: CanteenStaff | null
  onClose: () => void
}) {
  const editing = Boolean(staff)
  const save = useCanteenPeopleMutation((values: FormValues) => {
    const wage = values.daily_wage ? Number(values.daily_wage) : null
    if (staff) {
      return canteenPeopleApi.staffUpdate(staff.id, {
        name: values.name,
        mobile: values.mobile || null,
        role: values.role,
        status: values.status,
        staff_id: values.staff_id ? Number(values.staff_id) : null,
        joined_on: values.joined_on || undefined,
        daily_wage: wage,
        address: values.address || null,
      })
    }
    return canteenPeopleApi.staffCreate({
      name: values.name,
      mobile: values.mobile || undefined,
      role: values.role,
      status: values.status,
      staff_id: values.staff_id ? Number(values.staff_id) : undefined,
      joined_on: values.joined_on || undefined,
      daily_wage: wage ?? undefined,
      address: values.address || undefined,
    })
  })
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: staff?.name ?? '',
      mobile: staff?.mobile ?? '',
      role: staff?.role ?? ('' as CanteenStaffRole),
      status: staff?.status ?? 'active',
      staff_id: staff?.staff_id ? String(staff.staff_id) : '',
      joined_on: staff?.joined_on ?? '',
      daily_wage: staff?.daily_wage !== null && staff ? String(staff.daily_wage) : '',
      address: staff?.address ?? '',
    },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync(values)
      alerts.success(editing ? 'Canteen staff updated' : 'Canteen staff added', {
        description: values.name,
      })
      onClose()
    } catch (error) {
      applyApiError(error, setError, FIELDS, {
        STAFF_ALREADY_LINKED: 'staff_id',
        STAFF_NOT_FOUND: 'staff_id',
      })
    }
  })

  return (
    <AppModal
      open
      onOpenChange={(open) => !open && onClose()}
      title={editing ? 'Edit canteen staff' : 'Add canteen staff'}
      description='People who work in the canteen kitchen and counter. Link a school staff record to reuse their details.'
      formId={FORM_ID}
      submitText={editing ? 'Save changes' : 'Add staff'}
      loading={save.isPending}
      size='lg'
    >
      <form id={FORM_ID} noValidate onSubmit={submit} className='grid gap-4'>
        <FormAlert message={errors.root?.message} />
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField id='cs-name' label='Name' required error={errors.name?.message}>
            <Input
              id='cs-name'
              autoComplete='off'
              maxLength={100}
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
          </FormField>
          <FormField id='cs-mobile' label='Mobile' error={errors.mobile?.message}>
            <Input
              id='cs-mobile'
              inputMode='numeric'
              autoComplete='off'
              maxLength={10}
              placeholder='10-digit number'
              aria-invalid={Boolean(errors.mobile)}
              {...register('mobile')}
            />
          </FormField>
          <FormField id='cs-role' label='Role' required error={errors.role?.message}>
            <Controller
              control={control}
              name='role'
              render={({ field }) => (
                <Combobox
                  id='cs-role'
                  label='Role'
                  value={field.value || undefined}
                  placeholder='Choose role'
                  options={labelOptions(STAFF_ROLE)}
                  invalid={Boolean(errors.role)}
                  highlightSelected={false}
                  className='sm:w-full'
                  onChange={(value) => field.onChange(value ?? '')}
                />
              )}
            />
          </FormField>
          <FormField id='cs-status' label='Status' error={errors.status?.message}>
            <Controller
              control={control}
              name='status'
              render={({ field }) => (
                <Combobox
                  id='cs-status'
                  label='Status'
                  value={field.value}
                  placeholder='Choose status'
                  options={toneOptions(STAFF_STATUS)}
                  highlightSelected={false}
                  className='sm:w-full'
                  onChange={(value) => field.onChange((value ?? 'active') as CanteenStaffStatus)}
                />
              )}
            />
          </FormField>
          <FormField id='cs-wage' label='Daily wage (₹)' error={errors.daily_wage?.message}>
            <Input
              id='cs-wage'
              inputMode='decimal'
              autoComplete='off'
              placeholder='650'
              aria-invalid={Boolean(errors.daily_wage)}
              {...register('daily_wage')}
            />
          </FormField>
          <FormField id='cs-joined' label='Joined on' error={errors.joined_on?.message}>
            <Controller
              control={control}
              name='joined_on'
              render={({ field }) => (
                <DatePicker
                  id='cs-joined'
                  value={field.value}
                  placeholder='Pick a date'
                  className='sm:w-full'
                  clearable
                  onChange={(value: string) => field.onChange(value)}
                />
              )}
            />
          </FormField>
        </div>
        <FormField
          id='cs-link'
          label='School staff record'
          error={errors.staff_id?.message}
          hint='Optional. One school staff member can be linked to one canteen worker.'
        >
          <Controller
            control={control}
            name='staff_id'
            render={({ field }) => (
              <StaffLinkPicker
                id='cs-link'
                value={field.value || undefined}
                invalid={Boolean(errors.staff_id)}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
        <FormField id='cs-address' label='Address' error={errors.address?.message}>
          <Textarea
            id='cs-address'
            maxLength={300}
            aria-invalid={Boolean(errors.address)}
            {...register('address')}
          />
        </FormField>
      </form>
    </AppModal>
  )
}
