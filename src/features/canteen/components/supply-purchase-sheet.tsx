import { useState } from 'react'
import { Ban, PackageCheck, Send } from 'lucide-react'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { DetailList, ErrorState } from '@/components/common/display'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatDate, formatDateTime } from '@/lib/format'
import { canteenSupplyApi, usePurchase, useSupplyMutation, type SupplyAccess } from '../api-supply'
import { money, PURCHASE_STATUS, qty } from '../labels-supply'
import { ReceiveModal } from './supply-receive-modal'

export function PurchaseSheet({
  id,
  onClose,
  access,
}: {
  id?: number
  onClose: () => void
  access: SupplyAccess
}) {
  const [shownId, setShownId] = useState(id)
  if (id && id !== shownId) setShownId(id)
  const purchase = usePurchase(shownId ?? null)
  const data = purchase.data
  const [receiving, setReceiving] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const place = useSupplyMutation(() => canteenSupplyApi.placePurchase(data!.id))
  const cancel = useSupplyMutation(() => canteenSupplyApi.cancelPurchase(data!.id))

  const received = data?.lines.reduce((sum, line) => sum + line.received_quantity, 0) ?? 0
  const canPlace = access.stock && data?.status === 'draft'
  const canReceive = access.stock && (data?.status === 'ordered' || data?.status === 'partial')
  const canCancel =
    access.stock && (data?.status === 'draft' || data?.status === 'ordered') && received <= 0

  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action()
      alerts.success(message)
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
  }

  return (
    <Sheet open={Boolean(id)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{data?.po_no ?? 'Purchase order'}</SheetTitle>
          <SheetDescription>{data ? data.supplier.name : 'Loading'}</SheetDescription>
        </SheetHeader>
        <SheetBody className='grid content-start gap-5'>
          {purchase.isError ? (
            <ErrorState message={purchase.error.message} onRetry={() => purchase.refetch()} />
          ) : !data ? (
            <div className='grid gap-2'>
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className='h-12' />
              ))}
            </div>
          ) : (
            <>
              <div className='flex flex-wrap items-center gap-2'>
                <Badge tone={PURCHASE_STATUS[data.status].tone} dot>
                  {PURCHASE_STATUS[data.status].label}
                </Badge>
                <span className='tabular text-sm font-bold'>{money(data.total_amount)}</span>
              </div>
              {(canPlace || canReceive || canCancel) && (
                <div className='flex flex-wrap gap-2'>
                  {canPlace && (
                    <Button
                      size='sm'
                      loading={place.isPending}
                      onClick={() =>
                        void run(() => place.mutateAsync(undefined), 'Purchase order placed')
                      }
                    >
                      <Send />
                      Place order
                    </Button>
                  )}
                  {canReceive && (
                    <Button size='sm' onClick={() => setReceiving(true)}>
                      <PackageCheck />
                      Receive stock
                    </Button>
                  )}
                  {canCancel && (
                    <Button size='sm' variant='outline' onClick={() => setCancelling(true)}>
                      <Ban />
                      Cancel order
                    </Button>
                  )}
                </div>
              )}
              <DetailList
                items={[
                  { label: 'Order date', value: formatDate(data.order_date) },
                  { label: 'Expected on', value: formatDate(data.expected_date) },
                  { label: 'Received on', value: formatDateTime(data.received_at) },
                  { label: 'Note', value: data.note ?? '—' },
                ]}
              />
              <section className='grid gap-2'>
                <h3 className='text-sm font-bold'>Items ({data.line_count})</h3>
                <ul className='grid gap-2'>
                  {data.lines.map((line) => (
                    <li key={line.id} className='grid gap-0.5 rounded-md border px-3 py-2'>
                      <span className='flex items-start justify-between gap-2'>
                        <span className='min-w-0 truncate font-bold'>{line.stock_item_name}</span>
                        <span className='tabular shrink-0 font-bold'>{money(line.line_total)}</span>
                      </span>
                      <span className='tabular text-xs text-muted-foreground'>
                        {qty(line.quantity, line.unit)} at {money(line.unit_cost)} · received{' '}
                        {qty(line.received_quantity, line.unit)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </SheetBody>
      </SheetContent>
      <ReceiveModal
        purchase={receiving ? (data ?? null) : null}
        onClose={() => setReceiving(false)}
      />
      <ConfirmDialog
        open={cancelling}
        onOpenChange={setCancelling}
        title='Cancel purchase order'
        description={`Cancel ${data?.po_no ?? 'this order'}? This cannot be undone.`}
        confirmText='Cancel order'
        destructive
        loading={cancel.isPending}
        onConfirm={() =>
          void run(() => cancel.mutateAsync(undefined), 'Purchase order cancelled').then(() =>
            setCancelling(false)
          )
        }
      />
    </Sheet>
  )
}
