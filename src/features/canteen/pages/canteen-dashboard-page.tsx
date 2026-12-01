import { useState } from 'react'
import {
  AlertTriangle,
  CalendarX2,
  ClipboardList,
  Hourglass,
  IndianRupee,
  MessageSquareWarning,
  PackageX,
  Receipt,
  Salad,
  Table2,
  Trash2,
  UserRoundCheck,
  Wallet,
  WalletMinimal,
  type LucideIcon,
} from 'lucide-react'
import { DatePicker } from '@/components/common/date-picker'
import { EmptyState, ErrorState } from '@/components/common/display'
import { Page, PageHeader } from '@/components/common/page'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Skeleton } from '@/components/ui/skeleton'
import { can, useMe } from '@/features/auth/api'
import { todayIso } from '@/features/hostel/components/leave-helpers'
import { StatGrid } from '@/features/hostel/components/report-parts'
import { formatNumber } from '@/lib/format'
import { useCanteenDashboard, type CanteenDashboard } from '../api-people'
import { DashboardKpiCard } from '../components/dashboard-kpi-card'
import { DashboardPanels } from '../components/dashboard-panels'
import { DASHBOARD_PATHS, money } from '../labels-people'

type Kpi = {
  key: string
  label: string
  value: string | number
  hint: string
  icon: LucideIcon
  tone: 'primary' | 'success' | 'warning' | 'danger' | 'neutral'
  to: string
}

function kpisOf(data: CanteenDashboard): Kpi[] {
  const stock = data.stock
  return [
    {
      key: 'orders',
      label: 'Orders',
      value: data.orders.total,
      hint: `${data.orders.served} served · ${data.orders.cancelled} cancelled`,
      icon: ClipboardList,
      tone: 'primary',
      to: DASHBOARD_PATHS.orders,
    },
    {
      key: 'revenue',
      label: 'Revenue',
      value: money(data.sales.revenue),
      hint: 'Paid orders, not cancelled',
      icon: IndianRupee,
      tone: 'success',
      to: DASHBOARD_PATHS.orders,
    },
    {
      key: 'average',
      label: 'Average order value',
      value: money(data.sales.average_order_value),
      hint: 'Per paid order',
      icon: Receipt,
      tone: 'primary',
      to: DASHBOARD_PATHS.orders,
    },
    {
      key: 'unpaid',
      label: 'Unpaid',
      value: money(data.sales.unpaid_amount),
      hint: 'Live orders not yet paid',
      icon: Hourglass,
      tone: data.sales.unpaid_amount > 0 ? 'warning' : 'neutral',
      to: DASHBOARD_PATHS.orders,
    },
    {
      key: 'tokens',
      label: 'Tokens waiting',
      value: data.tokens_waiting,
      hint: 'Placed, preparing or ready',
      icon: Salad,
      tone: data.tokens_waiting > 0 ? 'warning' : 'neutral',
      to: DASHBOARD_PATHS.kitchen,
    },
    {
      key: 'tables',
      label: 'Tables occupied',
      value: data.tables_occupied,
      hint: 'Dining tables in use now',
      icon: Table2,
      tone: 'neutral',
      to: DASHBOARD_PATHS.orders,
    },
    {
      key: 'wallet',
      label: 'Wallet liability',
      value: money(data.wallet.liability),
      hint: `${money(data.wallet.topups_today)} topped up today`,
      icon: Wallet,
      tone: 'primary',
      to: DASHBOARD_PATHS.wallet,
    },
    {
      key: 'low-balance',
      label: 'Low-balance diners',
      value: data.wallet.low_balance_diners,
      hint: 'Below the low balance limit',
      icon: WalletMinimal,
      tone: data.wallet.low_balance_diners > 0 ? 'warning' : 'neutral',
      to: DASHBOARD_PATHS.wallet,
    },
    {
      key: 'stock',
      label: 'Low or out of stock',
      value: stock.low_or_out_items,
      hint: `${stock.out_of_stock_items} out of stock`,
      icon: PackageX,
      tone: stock.low_or_out_items > 0 ? 'danger' : 'neutral',
      to: DASHBOARD_PATHS.stock,
    },
    {
      key: 'expiring',
      label: 'Expiring soon',
      value: stock.expiring_items,
      hint: 'Within 7 days',
      icon: CalendarX2,
      tone: stock.expiring_items > 0 ? 'warning' : 'neutral',
      to: DASHBOARD_PATHS.stock,
    },
    {
      key: 'waste',
      label: 'Waste cost',
      value: money(data.waste_cost),
      hint: 'Recorded on this day',
      icon: Trash2,
      tone: data.waste_cost > 0 ? 'warning' : 'neutral',
      to: DASHBOARD_PATHS.stock,
    },
    {
      key: 'complaints',
      label: 'Open complaints',
      value: data.open_complaints,
      hint: 'Open or in progress',
      icon: MessageSquareWarning,
      tone: data.open_complaints > 0 ? 'danger' : 'neutral',
      to: DASHBOARD_PATHS.feedback,
    },
    {
      key: 'staff',
      label: 'Staff present',
      value: `${data.staff.present} / ${data.staff.total}`,
      hint: `${data.staff.absent} absent · ${data.staff.unmarked} not marked`,
      icon: UserRoundCheck,
      tone: data.staff.unmarked > 0 ? 'warning' : 'success',
      to: DASHBOARD_PATHS.staff,
    },
  ]
}

export function CanteenDashboardPage() {
  const me = useMe().data
  const allowed = can(me, 'canteen.view')
  const today = todayIso()
  const [date, setDate] = useState(today)
  const dashboard = useCanteenDashboard(date)
  const data = dashboard.data

  useShortcut('app.refresh', () => void dashboard.refetch())

  if (me && !allowed) {
    return (
      <Page>
        <PageHeader eyebrow='Canteen' title='Canteen dashboard' />
        <EmptyState
          icon={AlertTriangle}
          title='No access to the canteen'
          description='Ask the school admin for the canteen permission.'
        />
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Canteen dashboard'
        description='Orders, money, stock and people for one day. Tap a card to open the page behind it.'
        actions={
          <DatePicker
            id='canteen-dashboard-date'
            value={date}
            max={today}
            placeholder='Pick a day'
            align='end'
            className='sm:w-44'
            onChange={(value: string) => setDate(value || today)}
          />
        }
      />

      {dashboard.isError && !data ? (
        <ErrorState message={dashboard.error.message} onRetry={() => void dashboard.refetch()} />
      ) : !data ? (
        <div className='grid gap-6'>
          <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className='h-32 rounded-xl' />
            ))}
          </div>
          <Skeleton className='h-64 rounded-xl' />
        </div>
      ) : (
        <div className='grid gap-6'>
          <StatGrid className='xl:grid-cols-4 2xl:grid-cols-4'>
            {kpisOf(data).map((kpi) => (
              <DashboardKpiCard
                key={kpi.key}
                to={kpi.to}
                label={kpi.label}
                value={typeof kpi.value === 'number' ? formatNumber(kpi.value) : kpi.value}
                hint={kpi.hint}
                icon={kpi.icon}
                tone={kpi.tone}
              />
            ))}
          </StatGrid>
          <DashboardPanels data={data} />
        </div>
      )}
    </Page>
  )
}
