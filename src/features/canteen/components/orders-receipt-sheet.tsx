import { ErrorState } from '@/components/common/display'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime } from '@/lib/format'
import { useReceipt } from '../api-sales'
import { money, PAYMENT_MODE } from '../labels-sales'
import { PaymentStatusBadge, TokenChip } from './orders-parts'

export function OrdersReceiptSheet({
  orderId,
  onClose,
}: {
  orderId: number | null
  onClose: () => void
}) {
  const receipt = useReceipt(orderId)
  const data = receipt.data
  return (
    <Sheet open={orderId !== null} onOpenChange={(next) => !next && onClose()}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{data ? data.order_no : 'Bill'}</SheetTitle>
          <SheetDescription>
            {data ? `${data.order_date}${data.customer ? ` · ${data.customer}` : ''}` : 'Loading'}
          </SheetDescription>
        </SheetHeader>
        <SheetBody className='grid content-start gap-5'>
          {receipt.isError && (
            <ErrorState message={receipt.error.message} onRetry={() => receipt.refetch()} />
          )}
          {receipt.isPending && receipt.fetchStatus !== 'idle' && (
            <Skeleton className='h-64 w-full' />
          )}
          {data && (
            <>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <TokenChip label={data.token_label} />
                <div className='flex items-center gap-2'>
                  {data.card_no && (
                    <span className='tabular text-xs text-muted-foreground'>{data.card_no}</span>
                  )}
                  <PaymentStatusBadge status={data.payment_status} />
                </div>
              </div>
              <div className='divide-y rounded-lg border'>
                {data.lines.map((line, index) => (
                  <div
                    key={`${line.name}-${index}`}
                    className='flex items-center gap-3 px-3 py-2 text-sm'
                  >
                    <span className='min-w-0 flex-1 truncate'>
                      {line.quantity} × {line.name}
                    </span>
                    <span className='tabular shrink-0 text-muted-foreground'>
                      {money(line.unit_price)}
                    </span>
                    <span className='tabular w-20 shrink-0 text-right font-semibold'>
                      {money(line.line_total)}
                    </span>
                  </div>
                ))}
              </div>
              <div className='grid gap-1 text-sm'>
                <Row label='Subtotal' value={data.subtotal} />
                {data.discount_amount > 0 && <Row label='Discount' value={-data.discount_amount} />}
                <Row label='Tax' value={data.tax_amount} />
                <div className='flex items-center justify-between border-t pt-2 text-base font-extrabold'>
                  <span>Total</span>
                  <span className='tabular'>{money(data.total_amount)}</span>
                </div>
                <Row label='Paid' value={data.paid_amount} />
              </div>
              {data.payments.length > 0 && (
                <div className='grid gap-2'>
                  <h3 className='text-xs font-bold tracking-wide text-muted-foreground uppercase'>
                    Payments
                  </h3>
                  {data.payments.map((payment) => (
                    <div
                      key={payment.id}
                      className='flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm'
                    >
                      <span className='grid'>
                        <span className='font-semibold'>
                          {payment.is_refund ? 'Refund' : 'Payment'} · {PAYMENT_MODE[payment.mode]}
                        </span>
                        <span className='text-xs text-muted-foreground'>
                          {payment.receipt_no} · {formatDateTime(payment.created_at)}
                          {payment.reference ? ` · ${payment.reference}` : ''}
                        </span>
                      </span>
                      <span className='tabular font-semibold'>{money(payment.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
              {data.footer && (
                <p className='text-center text-xs text-muted-foreground'>{data.footer}</p>
              )}
            </>
          )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className='flex items-center justify-between text-muted-foreground'>
      <span>{label}</span>
      <span className='tabular'>{money(value)}</span>
    </div>
  )
}
