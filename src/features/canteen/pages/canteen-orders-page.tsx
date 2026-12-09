import { useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { ReceiptText, Tv } from 'lucide-react'
import { PlusIcon, ReceiptIcon } from '@/components/common/icon'
import { Page, PageHeader } from '@/components/common/page'
import { PageTabs, type PageTab } from '@/components/common/page-tabs'
import { Button } from '@/components/ui/button'
import { can, useMe } from '@/features/auth/api'
import type { Order, OrderPlaced } from '../api-sales'
import {
  CancelOrderModal,
  PayOrderModal,
  RefundOrderModal,
} from '../components/orders-action-modals'
import { OrdersBoardTab } from '../components/orders-board-tab'
import { OrdersListTab } from '../components/orders-list-tab'
import { OrdersNewModal } from '../components/orders-new-modal'
import { OrdersPaymentsTab } from '../components/orders-payments-tab'
import { OrdersPlacedModal } from '../components/orders-placed-modal'
import { OrdersReceiptSheet } from '../components/orders-receipt-sheet'
import type { CanteenOrdersSearch, OrderTab } from '../search-orders'

const route = getRouteApi('/_app/canteen/orders')

const TABS: PageTab<OrderTab>[] = [
  { value: 'orders', label: 'Orders', icon: ReceiptIcon },
  { value: 'board', label: 'Token board', icon: Tv },
  { value: 'payments', label: 'Payments', icon: ReceiptText },
]

export function CanteenOrdersPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/canteen/orders' })
  const me = useMe().data
  const canOrder = can(me, 'canteen.order')
  const [creating, setCreating] = useState(false)
  const [placed, setPlaced] = useState<OrderPlaced | null>(null)
  const [viewingId, setViewingId] = useState<number | null>(null)
  const [paying, setPaying] = useState<Order | null>(null)
  const [cancelling, setCancelling] = useState<Order | null>(null)
  const [refunding, setRefunding] = useState<Order | null>(null)

  const setSearch = (patch: Partial<CanteenOrdersSearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })

  const setPage = (page: number) => navigate({ search: (prev) => ({ ...prev, page }) })

  const setTab = (tab: OrderTab) =>
    navigate({
      search: (prev) => ({ tab, date: prev.date, page: 1 }),
      replace: true,
    })

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Orders and billing'
        description='Place counter orders, follow each token from the kitchen to the pickup, and take payments.'
        actions={
          canOrder && (
            <Button variant='primary' size='md' onClick={() => setCreating(true)}>
              <PlusIcon className='size-4' />
              New order
            </Button>
          )
        }
      />

      <PageTabs tabs={TABS} value={search.tab} onChange={setTab} label='Orders sections' />

      {search.tab === 'orders' && (
        <OrdersListTab
          search={search}
          setSearch={setSearch}
          setPage={setPage}
          canOrder={canOrder}
          onNew={() => setCreating(true)}
          onView={(order) => setViewingId(order.id)}
          onPay={setPaying}
          onCancel={setCancelling}
          onRefund={setRefunding}
        />
      )}
      {search.tab === 'board' && (
        <OrdersBoardTab date={search.date} onDateChange={(date) => setSearch({ date })} />
      )}
      {search.tab === 'payments' && (
        <OrdersPaymentsTab search={search} setSearch={setSearch} setPage={setPage} />
      )}

      <OrdersNewModal open={creating} onClose={() => setCreating(false)} onPlaced={setPlaced} />
      <OrdersPlacedModal order={placed} onClose={() => setPlaced(null)} onViewBill={setViewingId} />
      <OrdersReceiptSheet orderId={viewingId} onClose={() => setViewingId(null)} />
      <PayOrderModal order={paying} onClose={() => setPaying(null)} />
      <CancelOrderModal order={cancelling} onClose={() => setCancelling(null)} />
      <RefundOrderModal order={refunding} onClose={() => setRefunding(null)} />
    </Page>
  )
}
