import { AlertTriangle } from 'lucide-react'
import { AppModal } from '@/components/common/app-modal'
import { Button } from '@/components/ui/button'
import type { OrderPlaced } from '../api-sales'
import { money } from '../labels-sales'
import { PaymentStatusBadge } from './orders-parts'

export function OrdersPlacedModal({
  order,
  onClose,
  onViewBill,
}: {
  order: OrderPlaced | null
  onClose: () => void
  onViewBill: (id: number) => void
}) {
  return (
    <AppModal
      open={Boolean(order)}
      onOpenChange={(next) => !next && onClose()}
      title='Order placed'
      description={order ? order.order_no : undefined}
      size='sm'
      footer={
        <div className='flex flex-wrap justify-end gap-2'>
          <Button
            variant='secondary'
            onClick={() => {
              if (order) onViewBill(order.id)
              onClose()
            }}
          >
            View bill
          </Button>
          <Button variant='primary' onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      {order && (
        <div className='grid gap-4'>
          <div className='grid place-items-center gap-1 rounded-xl border bg-primary/5 py-6'>
            <span className='text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
              Token
            </span>
            <span className='tabular text-6xl font-extrabold tracking-tight text-primary'>
              {order.token_label}
            </span>
          </div>
          <div className='flex flex-wrap items-center justify-between gap-2 text-sm'>
            <span className='font-semibold'>
              {order.person?.name ?? order.customer_name ?? 'Walk-in'}
            </span>
            <span className='flex items-center gap-2'>
              <PaymentStatusBadge status={order.payment_status} />
              <span className='tabular font-extrabold'>{money(order.total_amount)}</span>
            </span>
          </div>
          {order.warnings.length > 0 && (
            <ul className='grid gap-1.5 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning'>
              {order.warnings.map((warning) => (
                <li key={warning} className='flex items-start gap-2'>
                  <AlertTriangle className='mt-0.5 size-4 shrink-0' />
                  <span>{warning}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </AppModal>
  )
}
