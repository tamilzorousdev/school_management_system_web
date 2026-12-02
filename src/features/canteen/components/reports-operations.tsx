import {
  ArrowDownToLine,
  ArrowUpFromLine,
  PackageX,
  Trash2,
  TriangleAlert,
  Wallet,
  WalletCards,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { Column } from '@/components/common/data-table'
import { StatCard } from '@/components/common/display'
import { shortDate } from '@/features/hostel/components/report-helpers'
import {
  BarList,
  ColumnChart,
  ReportFrame,
  Section,
  StatGrid,
} from '@/features/hostel/components/report-parts'
import {
  useCanteenReport,
  type PurchaseSupplierRow,
  type ReportRange,
  type StockConsumptionRow,
  type StockValuationRow,
  type WalletPersonRow,
  type WasteItemRow,
} from '../api-people'
import { formatNumber } from '@/lib/format'
import { humanize, money, percentText } from '../labels-people'
import { ReportTable } from './reports-table'

const personColumns = (amountLabel: string): Column<WalletPersonRow>[] => [
  {
    key: 'name',
    header: 'DINER',
    cell: (row) => (
      <div className='grid min-w-0'>
        <span className='truncate font-semibold'>{row.name}</span>
        <span className='text-xs text-muted-foreground'>{row.card_no}</span>
      </div>
    ),
  },
  { key: 'amount', header: amountLabel, align: 'right', cell: (row) => money(row.amount) },
]

export function ReportsWalletView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('wallet', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <StatGrid>
            <StatCard
              label='Top-ups'
              value={money(data.topups)}
              hint='Added to wallets'
              icon={ArrowDownToLine}
              tone='success'
            />
            <StatCard
              label='Spend'
              value={money(data.spend)}
              hint='Paid from wallets'
              icon={ArrowUpFromLine}
              tone='primary'
            />
            <StatCard
              label='Refunds'
              value={money(data.refunds)}
              hint='Returned to wallets'
              icon={WalletCards}
              tone={data.refunds > 0 ? 'warning' : 'neutral'}
            />
            <StatCard
              label='Liability'
              value={money(data.liability)}
              hint='Money held in wallets now'
              icon={Wallet}
              tone='primary'
            />
          </StatGrid>
          <div className='grid gap-6 lg:grid-cols-2'>
            <Section title='Top spenders' description='Spent in this period' flush>
              <ReportTable
                rows={data.top_spenders}
                columns={personColumns('SPENT')}
                rowKey={(row) => row.diner_id}
                empty='No wallet spend in this period'
              />
            </Section>
            <Section title='Low balances' description='Current balance, lowest first' flush>
              <ReportTable
                rows={data.low_balance}
                columns={personColumns('BALANCE')}
                rowKey={(row) => row.diner_id}
                empty='No low balances'
              />
            </Section>
          </div>
        </>
      )}
    </ReportFrame>
  )
}

const LEVEL = {
  out: { label: 'Out', tone: 'danger' },
  low: { label: 'Low', tone: 'warning' },
  ok: { label: 'OK', tone: 'success' },
} as const

const attentionColumns: Column<StockValuationRow>[] = [
  { key: 'name', header: 'ITEM', cell: (row) => <span className='font-semibold'>{row.name}</span> },
  {
    key: 'on_hand',
    header: 'ON HAND',
    align: 'right',
    cell: (row) => `${formatNumber(row.quantity_on_hand, 2)} ${row.unit}`,
  },
  {
    key: 'reorder',
    header: 'REORDER AT',
    align: 'right',
    cell: (row) => `${formatNumber(row.reorder_level, 2)} ${row.unit}`,
  },
  { key: 'value', header: 'VALUE', align: 'right', cell: (row) => money(row.value) },
  {
    key: 'status',
    header: 'LEVEL',
    cell: (row) => (
      <Badge tone={LEVEL[row.status].tone} dot>
        {LEVEL[row.status].label}
      </Badge>
    ),
  },
]

const consumptionColumns: Column<StockConsumptionRow>[] = [
  { key: 'name', header: 'ITEM', cell: (row) => <span className='font-semibold'>{row.name}</span> },
  {
    key: 'issued',
    header: 'ISSUED',
    align: 'right',
    cell: (row) => `${formatNumber(row.issued, 2)} ${row.unit}`,
  },
  {
    key: 'wasted',
    header: 'WASTED',
    align: 'right',
    cell: (row) => `${formatNumber(row.wasted, 2)} ${row.unit}`,
  },
  { key: 'cost', header: 'COST', align: 'right', cell: (row) => money(row.cost) },
]

export function ReportsStockView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('stock', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <StatGrid>
            <StatCard
              label='Stock value'
              value={money(data.valuation)}
              hint='At cost, right now'
              icon={Wallet}
              tone='primary'
            />
            <StatCard
              label='Low items'
              value={data.low_items}
              hint='At or below reorder level'
              icon={TriangleAlert}
              tone={data.low_items > 0 ? 'warning' : 'neutral'}
            />
            <StatCard
              label='Out of stock'
              value={data.out_items}
              hint='Nothing on hand'
              icon={PackageX}
              tone={data.out_items > 0 ? 'danger' : 'neutral'}
            />
          </StatGrid>
          <Section title='Needs attention' description='Low and out of stock items' flush>
            <ReportTable
              rows={data.attention_items}
              columns={attentionColumns}
              rowKey={(row) => row.stock_item_id}
              empty='Every item is above its reorder level'
            />
          </Section>
          <Section title='Consumption' description='Issued and wasted in this period' flush>
            <ReportTable
              rows={data.consumption}
              columns={consumptionColumns}
              rowKey={(row) => row.stock_item_id}
              empty='No stock used in this period'
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}

const supplierColumns: Column<PurchaseSupplierRow>[] = [
  {
    key: 'name',
    header: 'SUPPLIER',
    cell: (row) => <span className='font-semibold'>{row.name}</span>,
  },
  { key: 'orders', header: 'ORDERS', align: 'right', cell: (row) => row.orders },
  { key: 'spend', header: 'SPEND', align: 'right', cell: (row) => money(row.spend) },
]

export function ReportsPurchasesView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('purchases', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <StatGrid>
            <StatCard
              label='Total spend'
              value={money(data.total_spend)}
              hint='Goods received in this period'
              icon={ArrowUpFromLine}
              tone='primary'
            />
          </StatGrid>
          <Section title='Spend by day' description='Hover a bar for the numbers'>
            <ColumnChart
              label='Purchase spend by day'
              empty='No purchases received in this period.'
              points={data.by_day.map((day) => ({
                key: day.date,
                label: shortDate(day.date),
                value: day.spend,
                display: `${money(day.spend)} · ${day.orders} orders`,
              }))}
            />
          </Section>
          <Section title='By supplier' flush>
            <ReportTable
              rows={data.by_supplier}
              columns={supplierColumns}
              rowKey={(row) => row.supplier_id}
              empty='No purchases received in this period'
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}

const wasteItemColumns: Column<WasteItemRow>[] = [
  {
    key: 'name',
    header: 'ITEM',
    cell: (row) => <span className='font-semibold'>{row.item_name}</span>,
  },
  {
    key: 'quantity',
    header: 'QUANTITY',
    align: 'right',
    cell: (row) => formatNumber(row.quantity, 2),
  },
  { key: 'cost', header: 'COST', align: 'right', cell: (row) => money(row.cost) },
]

export function ReportsWasteView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('waste', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <StatGrid>
            <StatCard
              label='Waste cost'
              value={money(data.total_cost)}
              hint='Recorded in this period'
              icon={Trash2}
              tone={data.total_cost > 0 ? 'warning' : 'neutral'}
            />
            <StatCard
              label='Share of sales'
              value={percentText(data.waste_percent_of_sales)}
              hint='Waste cost as % of revenue'
              icon={TriangleAlert}
              tone={data.waste_percent_of_sales > 5 ? 'danger' : 'neutral'}
            />
          </StatGrid>
          <Section title='By reason' description='Cost of waste per reason'>
            <BarList
              tone='warning'
              empty='No waste recorded in this period.'
              items={data.by_reason.map((row) => ({
                key: row.reason,
                label: humanize(row.reason),
                value: row.cost,
                display: `${money(row.cost)} · ${row.entries} entries`,
              }))}
            />
          </Section>
          <Section title='By item' flush>
            <ReportTable
              rows={data.by_item}
              columns={wasteItemColumns}
              rowKey={(row) => row.item_name}
              empty='No waste recorded in this period'
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}
