import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { FormField } from '@/components/common/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { canteenMenuApi, useCanteenMenuMutation, type Counter } from '../api-menu'
import { textOrNull } from '../labels-menu'
import { applyApiError } from './menu-form-errors'
import { RootError, SwitchRow } from './menu-fields'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(60, 'Keep it under 60'),
  description: z.string().trim().max(200, 'Keep it under 200 characters'),
  active: z.boolean(),
})
type Values = z.infer<typeof schema>

const FORM_ID = 'canteen-counter-form'

export function SetupCounterModal({
  open,
  onOpenChange,
  item,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: Counter | null
}) {
  const save = useCanteenMenuMutation(
    ({ id, input }: { id?: number; input: Parameters<typeof canteenMenuApi.createCounter>[0] }) =>
      id ? canteenMenuApi.updateCounter(id, input) : canteenMenuApi.createCounter(input)
  )
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={item ? 'Edit counter' : 'Add counter'}
      description='A serving counter where orders are billed and handed over.'
      formId={FORM_ID}
      submitText={item ? 'Save counter' : 'Add counter'}
      loading={save.isPending}
    >
      {open && (
        <CounterForm
          item={item}
          onSubmit={async (input) => {
            await save.mutateAsync({ id: item?.id, input })
            alerts.success(item ? 'Counter saved' : 'Counter added')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function CounterForm({
  item,
  onSubmit,
}: {
  item: Counter | null
  onSubmit: (input: Parameters<typeof canteenMenuApi.createCounter>[0]) => Promise<void>
}) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: item?.name ?? '',
      description: item?.description ?? '',
      active: item?.active ?? true,
    },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit({
        name: values.name,
        description: textOrNull(values.description),
        active: values.active,
      })
    } catch (error) {
      applyApiError(error, setError, ['name', 'description', 'active'], {
        CANTEEN_COUNTER_EXISTS: 'name',
      })
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <RootError message={errors.root?.message} />
      <FormField id='counter-name' label='Name' required error={errors.name?.message}>
        <Input
          id='counter-name'
          autoFocus
          placeholder='Counter 1'
          aria-invalid={Boolean(errors.name)}
          {...register('name')}
        />
      </FormField>
      <FormField id='counter-description' label='Description' error={errors.description?.message}>
        <Textarea id='counter-description' maxLength={200} {...register('description')} />
      </FormField>
      <Controller
        control={control}
        name='active'
        render={({ field }) => (
          <SwitchRow
            id='counter-active'
            label='Active'
            checked={field.value}
            onChange={field.onChange}
            hint='Inactive counters cannot take orders.'
          />
        )}
      />
    </form>
  )
}
