import { Badge } from '@/components/ui/badge'
import type { OrderStatus, PaymentStatus } from '../api-sales'
import { ORDER_STATUS, PAYMENT_STATUS } from '../labels-sales'

export function FormError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p
      role='alert'
      className='rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive'
    >
      {message}
    </p>
  )
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const entry = ORDER_STATUS[status]
  return (
    <Badge tone={entry.tone} dot>
      {entry.label}
    </Badge>
  )
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const entry = PAYMENT_STATUS[status]
  return <Badge tone={entry.tone}>{entry.label}</Badge>
}

export function TokenChip({ label }: { label: string }) {
  return (
    <span className='tabular inline-flex min-w-12 items-center justify-center rounded-md bg-primary/10 px-2 py-0.5 text-sm font-extrabold text-primary'>
      {label}
    </span>
  )
}
