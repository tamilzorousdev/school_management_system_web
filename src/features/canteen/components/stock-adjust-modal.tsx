import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { FormField } from '@/components/common/form-field'
import { SegmentedControl } from '@/components/common/segmented-control'
import { Input } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import {
  ADJUST_KINDS,
  canteenSupplyApi,
  useSupplyMutation,
  type AdjustKind,
  type StockItem,
} from '../api-supply'
import { ADJUST_KIND, blankToNull, mapApiError, qty } from '../labels-supply'
import { FormAlert } from './supply-shared'

const FORM_ID = 'canteen-stock-adjust-form'

const schema = z.object({
  kind: z.enum(ADJUST_KINDS),
  direction: z.enum(['add', 'remove']),
  quantity: z
    .string()
    .trim()
    .refine((value) => /^\d+(\.\d{1,3})?$/.test(value) && Number(value) > 0, 'Enter a quantity'),
  note: z.string().trim().max(200, 'Keep it under 200 characters'),
})

type FormValues = z.infer<typeof schema>

const KIND_OPTIONS = ADJUST_KINDS.map((value) => ({ value, label: ADJUST_KIND[value] }))

export function StockAdjustModal({
  item,
  onClose,
}: {
  item: StockItem | null
  onClose: () => void
}) {
  const adjust = useSupplyMutation(
    (input: { kind: AdjustKind; quantity: number; note: string | null }) =>
      canteenSupplyApi.adjustStock(item!.id, input)
  )
  return (
    <AppModal
      open={Boolean(item)}
      onOpenChange={(open) => !open && onClose()}
      title='Adjust stock'
      description={item ? `${item.name}: ${qty(item.quantity_on_hand, item.unit)} on hand` : ''}
      formId={FORM_ID}
      submitText='Save'
      loading={adjust.isPending}
    >
      {item && (
        <AdjustForm
          unit={item.unit}
          onSubmit={async (values) => {
            const amount = Number(values.quantity)
            const movement = await adjust.mutateAsync({
              kind: values.kind,
              quantity:
                values.kind === 'adjustment' && values.direction === 'remove' ? -amount : amount,
              note: blankToNull(values.note),
            })
            alerts.success('Stock updated', {
              description: `${item.name}: balance now ${qty(movement.balance_after, item.unit)}`,
            })
            onClose()
          }}
        />
      )}
    </AppModal>
  )
}

function AdjustForm({
  unit,
  onSubmit,
}: {
  unit: string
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
    defaultValues: { kind: 'adjustment', direction: 'add', quantity: '', note: '' },
  })
  const kind = useWatch({ control, name: 'kind' })

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      mapApiError(error, setError, ['kind', 'quantity', 'note'], {
        STOCK_INSUFFICIENT: 'quantity',
        STOCK_QUANTITY_INVALID: 'quantity',
      })
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormAlert message={errors.root?.message} />
      <FormField id='adjust-kind' label='What happened' required error={errors.kind?.message}>
        <Controller
          control={control}
          name='kind'
          render={({ field }) => (
            <SegmentedControl
              label='What happened'
              value={field.value}
              onChange={field.onChange}
              options={KIND_OPTIONS}
              className='flex w-full [&>button]:flex-1'
            />
          )}
        />
      </FormField>
      {kind === 'adjustment' && (
        <FormField id='adjust-direction' label='Direction'>
          <Controller
            control={control}
            name='direction'
            render={({ field }) => (
              <SegmentedControl
                label='Direction'
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: 'add', label: 'Add to stock' },
                  { value: 'remove', label: 'Remove from stock' },
                ]}
                className='flex w-full [&>button]:flex-1'
              />
            )}
          />
        </FormField>
      )}
      <FormField
        id='adjust-qty'
        label={`Quantity (${unit})`}
        required
        error={errors.quantity?.message}
      >
        <Input
          id='adjust-qty'
          autoFocus
          inputMode='decimal'
          aria-invalid={Boolean(errors.quantity)}
          {...register('quantity')}
        />
      </FormField>
      <FormField id='adjust-note' label='Note' error={errors.note?.message}>
        <Input
          id='adjust-note'
          autoComplete='off'
          placeholder='Physical count correction'
          aria-invalid={Boolean(errors.note)}
          {...register('note')}
        />
      </FormField>
    </form>
  )
}
