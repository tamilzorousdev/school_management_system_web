import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { FormField } from '@/components/common/form-field'
import { Input } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { canteenSupplyApi, useSupplyMutation, type Purchase } from '../api-supply'
import { isDecimal, mapApiError, qty } from '../labels-supply'
import { FormAlert } from './supply-shared'

const FORM_ID = 'canteen-receive-form'

const schema = z.object({
  lines: z.array(
    z.object({
      line_id: z.number(),
      remaining: z.number(),
      quantity: z.string().trim(),
    })
  ),
})

type FormValues = z.infer<typeof schema>

const remainingOf = (line: Purchase['lines'][number]) =>
  Math.max(0, Number((line.quantity - line.received_quantity).toFixed(3)))

export function ReceiveModal({
  purchase,
  onClose,
}: {
  purchase: Purchase | null
  onClose: () => void
}) {
  const receive = useSupplyMutation((input: { line_id: number; quantity: number }[]) =>
    canteenSupplyApi.receivePurchase(purchase!.id, { lines: input })
  )
  return (
    <AppModal
      open={Boolean(purchase)}
      onOpenChange={(open) => !open && onClose()}
      title='Receive stock'
      description={
        purchase ? `${purchase.po_no} from ${purchase.supplier.name}. Enter what arrived.` : ''
      }
      formId={FORM_ID}
      submitText='Receive stock'
      loading={receive.isPending}
      size='lg'
    >
      {purchase && (
        <ReceiveForm
          purchase={purchase}
          onSubmit={async (input) => {
            const result = await receive.mutateAsync(input)
            alerts.success('Stock received', {
              description:
                result.status === 'received' ? 'The order is complete.' : 'Some items are pending.',
            })
            onClose()
          }}
        />
      )}
    </AppModal>
  )
}

function ReceiveForm({
  purchase,
  onSubmit,
}: {
  purchase: Purchase
  onSubmit: (input: { line_id: number; quantity: number }[]) => Promise<void>
}) {
  const pending = purchase.lines.filter((line) => remainingOf(line) > 0)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      lines: pending.map((line) => ({
        line_id: line.id,
        remaining: remainingOf(line),
        quantity: String(remainingOf(line)),
      })),
    },
  })

  const submit = handleSubmit(async (values) => {
    let invalid = false
    values.lines.forEach((line, index) => {
      const text = line.quantity
      if (!text) return
      if (!isDecimal(text, 3) || Number(text) > line.remaining) {
        invalid = true
        setError(`lines.${index}.quantity`, {
          message: `Enter 0 to ${qty(line.remaining)}`,
        })
      }
    })
    if (invalid) return
    const input = values.lines
      .filter((line) => line.quantity && Number(line.quantity) > 0)
      .map((line) => ({ line_id: line.line_id, quantity: Number(line.quantity) }))
    if (!input.length) {
      setError('root', { message: 'Enter the quantity received for at least one item' })
      return
    }
    try {
      await onSubmit(input)
    } catch (error) {
      mapApiError(error, setError, ['lines'])
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      <FormAlert message={errors.root?.message} />
      <ul className='grid gap-3'>
        {pending.map((line, index) => (
          <li
            key={line.id}
            className='grid gap-2 rounded-md border p-3 sm:grid-cols-[minmax(0,1fr)_10rem] sm:items-start'
          >
            <span className='grid min-w-0'>
              <span className='truncate font-bold'>{line.stock_item_name}</span>
              <span className='tabular text-xs text-muted-foreground'>
                Ordered {qty(line.quantity, line.unit)} · received{' '}
                {qty(line.received_quantity, line.unit)} · pending{' '}
                {qty(remainingOf(line), line.unit)}
              </span>
            </span>
            <FormField
              id={`receive-${line.id}`}
              label={`Received (${line.unit})`}
              error={errors.lines?.[index]?.quantity?.message}
            >
              <Input
                id={`receive-${line.id}`}
                inputMode='decimal'
                aria-invalid={Boolean(errors.lines?.[index]?.quantity)}
                {...register(`lines.${index}.quantity`)}
              />
            </FormField>
          </li>
        ))}
      </ul>
    </form>
  )
}
