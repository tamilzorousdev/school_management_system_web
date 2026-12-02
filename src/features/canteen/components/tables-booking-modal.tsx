import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { DatePicker } from '@/components/common/date-picker'
import { FormField } from '@/components/common/form-field'
import { Input } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import {
  canteenSupplyApi,
  MEAL_SLOTS,
  useSupplyMutation,
  type MealSlot,
  type TableLayoutRow,
} from '../api-supply'
import { blankToNull, mapApiError, SLOT_OPTIONS, todayIso } from '../labels-supply'
import { FormAlert } from './supply-shared'

const FORM_ID = 'canteen-booking-form'

const schema = z.object({
  table_id: z.string().min(1, 'Choose a table'),
  booking_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
  slot: z.enum(MEAL_SLOTS, { message: 'Choose a meal' }),
  party_size: z
    .string()
    .trim()
    .refine(
      (value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 50,
      'Enter 1 to 50'
    ),
  guest_name: z
    .string()
    .trim()
    .min(1, 'Enter the guest name')
    .max(100, 'Keep it under 100 characters'),
})

type FormValues = z.infer<typeof schema>

export function BookingModal({
  open,
  onOpenChange,
  tables,
  tableId,
  date,
  slot,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  tables: TableLayoutRow[]
  tableId?: number
  date: string
  slot: MealSlot
}) {
  const book = useSupplyMutation((values: FormValues) =>
    canteenSupplyApi.book({
      table_id: Number(values.table_id),
      booking_date: values.booking_date,
      slot: values.slot,
      party_size: Number(values.party_size),
      guest_name: blankToNull(values.guest_name),
    })
  )
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title='Book a table'
      description='Reserve a table for a meal. Seat the guests when they arrive.'
      formId={FORM_ID}
      submitText='Book table'
      loading={book.isPending}
    >
      {open && (
        <BookingForm
          tables={tables}
          tableId={tableId}
          date={date}
          slot={slot}
          onSubmit={async (values) => {
            await book.mutateAsync(values)
            alerts.success('Table booked')
            onOpenChange(false)
          }}
        />
      )}
    </AppModal>
  )
}

function BookingForm({
  tables,
  tableId,
  date,
  slot,
  onSubmit,
}: {
  tables: TableLayoutRow[]
  tableId?: number
  date: string
  slot: MealSlot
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
      table_id: tableId ? String(tableId) : '',
      booking_date: date || todayIso(),
      slot,
      party_size: '2',
      guest_name: '',
    },
  })

  const tableOptions = tables.map((table) => ({
    value: String(table.id),
    label: table.name,
    hint: `${table.seats} seats`,
  }))

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      mapApiError(
        error,
        setError,
        ['table_id', 'booking_date', 'slot', 'party_size', 'guest_name'],
        {
          TABLE_BOOKED: 'table_id',
          TABLE_INACTIVE: 'table_id',
          PARTY_TOO_LARGE: 'party_size',
          BOOKING_GUEST_REQUIRED: 'guest_name',
        }
      )
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormAlert message={errors.root?.message} />
      <div className='grid gap-4 sm:grid-cols-2'>
        <FormField
          id='booking-table'
          label='Table'
          required
          error={errors.table_id?.message}
          className='sm:col-span-2'
        >
          <Controller
            control={control}
            name='table_id'
            render={({ field }) => (
              <Combobox
                id='booking-table'
                label='Table'
                value={field.value || undefined}
                options={tableOptions}
                placeholder='Choose table'
                emptyText='No tables set up yet'
                invalid={Boolean(errors.table_id)}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
        <FormField id='booking-date' label='Date' required error={errors.booking_date?.message}>
          <Controller
            control={control}
            name='booking_date'
            render={({ field }) => (
              <DatePicker
                id='booking-date'
                value={field.value}
                min={todayIso()}
                onChange={(value: string) => field.onChange(value)}
                invalid={Boolean(errors.booking_date)}
              />
            )}
          />
        </FormField>
        <FormField id='booking-slot' label='Meal' required error={errors.slot?.message}>
          <Controller
            control={control}
            name='slot'
            render={({ field }) => (
              <Combobox
                id='booking-slot'
                label='Meal'
                value={field.value}
                options={SLOT_OPTIONS}
                placeholder='Choose meal'
                invalid={Boolean(errors.slot)}
                onChange={(value) => field.onChange(value ?? '')}
              />
            )}
          />
        </FormField>
        <FormField
          id='booking-guest'
          label='Guest name'
          required
          error={errors.guest_name?.message}
        >
          <Input
            id='booking-guest'
            autoComplete='off'
            placeholder='Visiting parent'
            aria-invalid={Boolean(errors.guest_name)}
            {...register('guest_name')}
          />
        </FormField>
        <FormField
          id='booking-party'
          label='Party size'
          required
          error={errors.party_size?.message}
        >
          <Input
            id='booking-party'
            inputMode='numeric'
            aria-invalid={Boolean(errors.party_size)}
            {...register('party_size')}
          />
        </FormField>
      </div>
    </form>
  )
}
