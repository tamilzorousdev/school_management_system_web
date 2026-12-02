import { Clock, CreditCard, Wallet } from 'lucide-react'
import type { Column } from '@/components/common/data-table'
import { StatCard } from '@/components/common/display'
import {
  BarList,
  ColumnChart,
  ReportFrame,
  Section,
  StatGrid,
} from '@/features/hostel/components/report-parts'
import {
  useCanteenReport,
  type PaymentModeRow,
  type ReportRange,
  type SlotRow,
} from '../api-people'
import {
  hourLabel,
  humanize,
  money,
  PAYMENT_MODE_LABEL,
  percentText,
  SLOT_LABEL,
} from '../labels-people'
import { ReportTable } from './reports-table'

const modeLabel = (mode: string) => PAYMENT_MODE_LABEL[mode] ?? humanize(mode)

const modeColumns: Column<PaymentModeRow>[] = [
  { key: 'mode', header: 'MODE', cell: (row) => modeLabel(row.mode) },
  { key: 'payments', header: 'PAYMENTS', align: 'right', cell: (row) => row.payments },
  { key: 'collected', header: 'COLLECTED', align: 'right', cell: (row) => money(row.collected) },
  { key: 'refunded', header: 'REFUNDED', align: 'right', cell: (row) => money(row.refunded) },
  { key: 'net', header: 'NET', align: 'right', cell: (row) => money(row.net) },
  { key: 'share', header: 'SHARE', align: 'right', cell: (row) => percentText(row.share_percent) },
]

export function ReportsPaymentModesView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('payment-modes', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <StatGrid>
            <StatCard
              label='Wallet'
              value={money(data.wallet_vs_cash.wallet)}
              hint='Paid from diner wallets'
              icon={Wallet}
              tone='primary'
            />
            <StatCard
              label='Cash, UPI and card'
              value={money(data.wallet_vs_cash.cash_and_other)}
              hint='Paid at the counter'
              icon={CreditCard}
              tone='success'
            />
          </StatGrid>
          <Section title='Share by mode' description='Net collections'>
            <BarList
              max={100}
              empty='No payments in this period.'
              items={data.rows.map((row) => ({
                key: row.mode,
                label: modeLabel(row.mode),
                value: row.share_percent,
                display: `${percentText(row.share_percent)} · ${money(row.net)}`,
              }))}
            />
          </Section>
          <Section title='Payment modes' flush>
            <ReportTable
              rows={data.rows}
              columns={modeColumns}
              rowKey={(row) => row.mode}
              empty='No payments in this period'
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}

const slotColumns: Column<SlotRow>[] = [
  { key: 'slot', header: 'SLOT', cell: (row) => SLOT_LABEL[row.slot] ?? humanize(row.slot) },
  { key: 'orders', header: 'ORDERS', align: 'right', cell: (row) => row.orders },
  { key: 'revenue', header: 'REVENUE', align: 'right', cell: (row) => money(row.revenue) },
  {
    key: 'avg',
    header: 'AVG ORDER',
    align: 'right',
    cell: (row) => money(row.average_order_value),
  },
]

export function ReportsSlotsView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('slots', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <Section title='Revenue by slot' description='Breakfast, lunch, snacks and dinner'>
            <BarList
              tone='success'
              empty='No orders in this period.'
              items={data.rows.map((row) => ({
                key: row.slot,
                label: SLOT_LABEL[row.slot] ?? humanize(row.slot),
                value: row.revenue,
                display: `${money(row.revenue)} · ${row.orders} orders`,
              }))}
            />
          </Section>
          <Section title='Meal slots' flush>
            <ReportTable
              rows={data.rows}
              columns={slotColumns}
              rowKey={(row) => row.slot}
              empty='No orders in this period'
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}

export function ReportsPeakHoursView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('peak-hours', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <StatGrid>
            <StatCard
              label='Busiest hour'
              value={data.peak_hour === null ? '—' : hourLabel(data.peak_hour)}
              hint={data.peak_hour === null ? 'No orders in this period' : 'Most orders placed'}
              icon={Clock}
              tone='primary'
            />
          </StatGrid>
          <Section
            title='Orders by hour'
            description='School time zone, hover a bar for the numbers'
          >
            <ColumnChart
              label='Orders by hour of the day'
              empty='No orders in this period.'
              points={data.rows.map((row) => ({
                key: String(row.hour),
                label: hourLabel(row.hour),
                value: row.orders,
                display: `${row.orders} orders · ${money(row.revenue)}`,
              }))}
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}
