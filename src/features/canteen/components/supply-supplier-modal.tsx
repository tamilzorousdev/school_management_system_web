import type { ChangeEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { FormField } from '@/components/common/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { alerts } from '@/lib/alerts'
import {
  canteenSupplyApi,
  useSupplyMutation,
  type Supplier,
  type SupplierInput,
} from '../api-supply'
import { blankToNull, mapApiError } from '../labels-supply'
import { FormAlert } from './supply-shared'

const FORM_ID = 'canteen-supplier-form'

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the supplier name')
    .max(120, 'Keep it under 120 characters'),
  contact_person: z
    .string()
    .trim()
    .refine(
      (value) => !value || /^[6-9]\d{9}$/.test(value),
      'Enter a valid 10-digit phone number'
    ),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z
    .string()
    .trim()
    .max(120, 'Keep it under 120 characters')
    .refine((value) => !value || z.email().safeParse(value).success, 'Enter a valid email'),
  address: z.string().trim().max(300, 'Keep it under 300 characters'),
  gstin: z.string().trim().max(20, 'Keep it under 20 characters'),
  supplies: z.string().trim().max(200, 'Keep it under 200 characters'),
  active: z.boolean(),
})

type FormValues = z.infer<typeof schema>

export function SupplierModal({
  open,
  onOpenChange,
  supplier,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  supplier: Supplier | null
}) {
  const save = useSupplyMutation((input: SupplierInput) =>
    supplier
      ? canteenSupplyApi.updateSupplier(supplier.id, input)
      : canteenSupplyApi.createSupplier(input)
  )
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={supplier ? 'Edit supplier' : 'Add supplier'}
      description='Who the canteen buys rice, vegetables, oil and other stock from.'
      formId={FORM_ID}
      submitText={supplier ? 'Save changes' : 'Add supplier'}
      loading={save.isPending}
      size='lg'
    >
      {open && (
        <SupplierForm
          supplier={supplier}
          onSubmit={async (values) => {
            await save.mutateAsync({
              name: values.name,
              contact_person: blankToNull(values.contact_person),
              mobile: values.mobile,
              email: blankToNull(values.email),
              address: blankToNull(values.address),
              gstin: blankToNull(values.gstin),
              supplies: blankToNull(values.supplies),
              active: values.active,
            })
            alerts.success(supplier ? 'Supplier saved' : 'Supplier added')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function SupplierForm({
  supplier,
  onSubmit,
}: {
  supplier: Supplier | null
  onSubmit: (values: FormValues) => Promise<void>
}) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: supplier?.name ?? '',
      contact_person: supplier?.contact_person ?? '',
      mobile: supplier?.mobile ?? '',
      email: supplier?.email ?? '',
      address: supplier?.address ?? '',
      gstin: supplier?.gstin ?? '',
      supplies: supplier?.supplies ?? '',
      active: supplier?.active ?? true,
    },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      mapApiError(
        error,
        setError,
        ['name', 'contact_person', 'mobile', 'email', 'address', 'gstin', 'supplies'],
        { SUPPLIER_EXISTS: 'name' }
      )
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormAlert message={errors.root?.message} />
      <div className='grid gap-4 sm:grid-cols-2'>
        <FormField id='supplier-name' label='Name' required error={errors.name?.message}>
          <Input
            id='supplier-name'
            autoFocus
            autoComplete='off'
            placeholder='Sri Murugan Traders'
            aria-invalid={Boolean(errors.name)}
            {...register('name')}
          />
        </FormField>
        <FormField
          id='supplier-contact'
          label='Contact person'
          error={errors.contact_person?.message}
        >
          <Input
            id='supplier-contact'
            type='tel'
            inputMode='numeric'
            maxLength={10}
            autoComplete='off'
            aria-invalid={Boolean(errors.contact_person)}
            {...register('contact_person', {
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                event.target.value = event.target.value.replace(/\D/g, '').slice(0, 10)
              },
              setValueAs: (value: string) => value.replace(/\D/g, '').slice(0, 10),
            })}
          />
        </FormField>
        <FormField id='supplier-mobile' label='Mobile' required error={errors.mobile?.message}>
          <Input
            id='supplier-mobile'
            type='tel'
            inputMode='numeric'
            maxLength={10}
            autoComplete='off'
            aria-invalid={Boolean(errors.mobile)}
            {...register('mobile', {
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                event.target.value = event.target.value.replace(/\D/g, '').slice(0, 10)
              },
              setValueAs: (value: string) => value.replace(/\D/g, '').slice(0, 10),
            })}
          />
        </FormField>
        <FormField id='supplier-email' label='Email' error={errors.email?.message}>
          <Input
            id='supplier-email'
            type='email'
            autoComplete='off'
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </FormField>
        <FormField id='supplier-gstin' label='GSTIN' error={errors.gstin?.message}>
          <Input
            id='supplier-gstin'
            autoComplete='off'
            className='uppercase'
            aria-invalid={Boolean(errors.gstin)}
            {...register('gstin')}
          />
        </FormField>
        <FormField id='supplier-supplies' label='Supplies' error={errors.supplies?.message}>
          <Input
            id='supplier-supplies'
            autoComplete='off'
            placeholder='Rice, pulses, oil'
            aria-invalid={Boolean(errors.supplies)}
            {...register('supplies')}
          />
        </FormField>
        <FormField
          id='supplier-address'
          label='Address'
          error={errors.address?.message}
          className='sm:col-span-2'
        >
          <Textarea
            id='supplier-address'
            rows={2}
            aria-invalid={Boolean(errors.address)}
            {...register('address')}
          />
        </FormField>
        <Controller
          control={control}
          name='active'
          render={({ field }) => (
            <div className='flex items-center justify-between gap-3 rounded-md border px-3 py-2 sm:col-span-2'>
              <label htmlFor='supplier-active' className='text-sm font-semibold'>
                Active
              </label>
              <Switch id='supplier-active' checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
      </div>
    </form>
  )
}
