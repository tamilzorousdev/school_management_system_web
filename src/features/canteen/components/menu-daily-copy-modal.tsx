import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { DatePicker } from '@/components/common/date-picker'
import { FormField } from '@/components/common/form-field'
import { SegmentedControl } from '@/components/common/segmented-control'
import { alerts } from '@/lib/alerts'
import { canteenMenuApi, useCanteenMenuMutation, type MealSlot } from '../api-menu'
import { SLOT_LABEL, addDays, formatDayLabel } from '../labels-menu'
import { applyApiError } from './menu-form-errors'
import { RootError } from './menu-fields'

const schema = z.object({
  from_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
  scope: z.enum(['slot', 'all']),
})
type Values = z.infer<typeof schema>

const FORM_ID = 'canteen-daily-copy-form'

export function MenuDailyCopyModal({
  open,
  onOpenChange,
  date,
  slot,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  date: string
  slot: MealSlot
}) {
  const copy = useCanteenMenuMutation(canteenMenuApi.copyDay)
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title='Copy menu from another day'
      description={`Copies into ${formatDayLabel(date)}. Sold counts start again at zero.`}
      formId={FORM_ID}
      submitText='Copy menu'
      loading={copy.isPending}
    >
      {open && (
        <CopyForm
          date={date}
          slot={slot}
          onSubmit={async (input) => {
            await copy.mutateAsync(input)
            alerts.success('Menu copied')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function CopyForm({
  date,
  slot,
  onSubmit,
}: {
  date: string
  slot: MealSlot
  onSubmit: (input: Parameters<typeof canteenMenuApi.copyDay>[0]) => Promise<void>
}) {
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { from_date: addDays(date, -1), scope: 'slot' },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit({
        from_date: values.from_date,
        to_date: date,
        slot: values.scope === 'slot' ? slot : undefined,
      })
    } catch (error) {
      applyApiError(error, setError, ['from_date'])
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <RootError message={errors.root?.message} />
      <FormField id='copy-from' label='Copy from' required error={errors.from_date?.message}>
        <Controller
          control={control}
          name='from_date'
          render={({ field }) => (
            <DatePicker
              id='copy-from'
              value={field.value}
              clearable={false}
              invalid={Boolean(errors.from_date)}
              onChange={(value: string) => field.onChange(value)}
            />
          )}
        />
      </FormField>
      <FormField id='copy-scope' label='What to copy'>
        <Controller
          control={control}
          name='scope'
          render={({ field }) => (
            <SegmentedControl
              label='What to copy'
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: 'slot', label: `${SLOT_LABEL[slot]} only` },
                { value: 'all', label: 'All meals of the day' },
              ]}
              className='justify-self-start'
            />
          )}
        />
      </FormField>
    </form>
  )
}
