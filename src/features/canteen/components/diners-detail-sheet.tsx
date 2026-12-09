import { useState } from 'react'
import { Ban, ShieldCheck } from 'lucide-react'
import { CreditCardIcon, EditIcon, RefreshIcon } from '@/components/common/icon'
import { DetailList, ErrorState } from '@/components/common/display'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import {
  canteenSalesApi,
  useDiner,
  useSalesMutation,
  type Diner,
  type DinerStatus,
} from '../api-sales'
import {
  CARD_STATUS,
  DIET,
  DINER_STATUS,
  DINER_STATUS_OPTIONS,
  DINER_TYPE,
  errorMessage,
  money,
  personLine,
  slotsText,
} from '../labels-sales'
import { BlockCardModal, ReplaceCardDialog, UnblockCardDialog } from './diners-card-modals'
import { OrderStatusBadge, PaymentStatusBadge, TokenChip } from './orders-parts'

export function DinersDetailSheet({
  dinerId,
  canManage,
  onClose,
  onEdit,
}: {
  dinerId: number | null
  canManage: boolean
  onClose: () => void
  onEdit: (diner: Diner) => void
}) {
  const detail = useDiner(dinerId)
  const [blocking, setBlocking] = useState<Diner | null>(null)
  const [replacing, setReplacing] = useState<Diner | null>(null)
  const [unblocking, setUnblocking] = useState<Diner | null>(null)
  const setStatus = useSalesMutation((input: { id: number; status: DinerStatus }) =>
    canteenSalesApi.setDinerStatus(input.id, input.status)
  )
  const diner = detail.data

  const changeStatus = async (status: DinerStatus) => {
    if (!diner) return
    try {
      await setStatus.mutateAsync({ id: diner.id, status })
      alerts.success(`Diner is now ${DINER_STATUS[status].label.toLowerCase()}`)
    } catch (error) {
      alerts.error(errorMessage(error))
    }
  }

  return (
    <>
      <Sheet open={dinerId !== null} onOpenChange={(next) => !next && onClose()}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{diner ? diner.person.name : 'Diner'}</SheetTitle>
            <SheetDescription>
              {diner ? `${DINER_TYPE[diner.person_type]} · ${personLine(diner.person)}` : 'Loading'}
            </SheetDescription>
          </SheetHeader>
          <SheetBody className='grid content-start gap-5'>
            {detail.isError && (
              <ErrorState message={detail.error.message} onRetry={() => detail.refetch()} />
            )}
            {detail.isPending && <Skeleton className='h-64 w-full' />}
            {diner && (
              <>
                <div className='grid grid-cols-2 gap-3'>
                  <div className='grid gap-0.5 rounded-lg border p-3'>
                    <span className='text-xs font-semibold text-muted-foreground'>
                      Wallet balance
                    </span>
                    <span
                      className={`tabular text-2xl font-extrabold ${diner.wallet_balance < 0 ? 'text-destructive' : ''}`}
                    >
                      {money(diner.wallet_balance)}
                    </span>
                  </div>
                  <div className='grid gap-0.5 rounded-lg border p-3'>
                    <span className='text-xs font-semibold text-muted-foreground'>Spent today</span>
                    <span className='tabular text-2xl font-extrabold'>
                      {money(diner.today_spend)}
                    </span>
                    {diner.daily_limit !== null && (
                      <span className='text-xs text-muted-foreground'>
                        Limit {money(diner.daily_limit)}
                      </span>
                    )}
                  </div>
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                  <Badge tone={DINER_STATUS[diner.status].tone} dot>
                    {DINER_STATUS[diner.status].label}
                  </Badge>
                  <Badge tone={CARD_STATUS[diner.card_status].tone}>
                    Card {CARD_STATUS[diner.card_status].label.toLowerCase()}
                  </Badge>
                  <span className='tabular text-xs text-muted-foreground'>{diner.card_no}</span>
                </div>

                {canManage && (
                  <div className='flex flex-wrap gap-2'>
                    <Button variant='outline' size='sm' onClick={() => onEdit(diner)}>
                      <EditIcon />
                      Edit
                    </Button>
                    <Button variant='outline' size='sm' onClick={() => setReplacing(diner)}>
                      <RefreshIcon />
                      Replace card
                    </Button>
                    {diner.card_status === 'active' ? (
                      <Button variant='outline' size='sm' onClick={() => setBlocking(diner)}>
                        <Ban />
                        Block card
                      </Button>
                    ) : (
                      <Button variant='outline' size='sm' onClick={() => setUnblocking(diner)}>
                        <ShieldCheck />
                        Unblock card
                      </Button>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant='outline' size='sm' loading={setStatus.isPending}>
                          <CreditCardIcon />
                          Change status
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align='start'>
                        {DINER_STATUS_OPTIONS.filter((option) => option.value !== diner.status).map(
                          (option) => (
                            <DropdownMenuItem
                              key={option.value}
                              onSelect={() => void changeStatus(option.value as DinerStatus)}
                            >
                              Mark as {option.label.toLowerCase()}
                            </DropdownMenuItem>
                          )
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}

                <DetailList
                  items={[
                    { label: 'Diet', value: DIET[diner.diet] },
                    { label: 'Meal slots', value: slotsText(diner.meal_slots) },
                    { label: 'Allergies', value: diner.allergies ?? 'None noted' },
                    { label: 'Notes', value: diner.notes ?? '—' },
                  ]}
                />

                <div className='grid gap-2'>
                  <h3 className='text-xs font-bold tracking-wide text-muted-foreground uppercase'>
                    Recent orders
                  </h3>
                  {diner.recent_orders.length === 0 ? (
                    <p className='rounded-lg border px-3 py-6 text-center text-sm text-muted-foreground'>
                      No orders yet
                    </p>
                  ) : (
                    <ul className='divide-y rounded-lg border'>
                      {diner.recent_orders.map((order) => (
                        <li
                          key={order.id}
                          className='flex flex-wrap items-center gap-2 px-3 py-2 text-sm'
                        >
                          <TokenChip label={order.token_label} />
                          <span className='min-w-0 flex-1 truncate text-xs text-muted-foreground'>
                            {order.order_no}
                          </span>
                          <OrderStatusBadge status={order.status} />
                          <PaymentStatusBadge status={order.payment_status} />
                          <span className='tabular font-semibold'>{money(order.total_amount)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </SheetBody>
        </SheetContent>
      </Sheet>
      <BlockCardModal diner={blocking} onClose={() => setBlocking(null)} />
      <ReplaceCardDialog diner={replacing} onClose={() => setReplacing(null)} />
      <UnblockCardDialog diner={unblocking} onClose={() => setUnblocking(null)} />
    </>
  )
}
