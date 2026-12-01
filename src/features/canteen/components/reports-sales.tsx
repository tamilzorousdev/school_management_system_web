import { Banknote, ClipboardList, Percent, RotateCcw } from 'lucide-react'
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
  type CategorySalesRow,
  type ItemSalesRow,
  type ReportRange,
  type SalesDay,
} from '../api-people'
import { money, percentText } from '../labels-people'
import { ReportTable } from './reports-table'

const dayColumns: Column<SalesDay>[] = [
  { key: 'date', header: 'DATE', cell: (row) => shortDate(row.date) },
  { key: 'orders', header: 'ORDERS', align: 'right', cell: (row) => row.orders },
  { key: 'revenue', header: 'REVENUE', align: 'right', cell: (row) => money(row.revenue) },
  { key: 'tax', header: 'TAX', align: 'right', cell: (row) => money(row.tax) },
  { key: 'discount', header: 'DISCOUNT', align: 'right', cell: (row) => money(row.discount) },
  { key: 'refunds', header: 'REFUNDS', align: 'right', cell: (row) => money(row.refunds) },
]

export function ReportsSalesView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('sales', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <StatGrid>
            <StatCard
              label='Revenue'
              value={money(data.totals.revenue)}
              hint={`${data.totals.orders} orders`}
              icon={Banknote}
              tone='success'
            />
            <StatCard
              label='Orders'
              value={data.totals.orders}
              hint='Paid, not cancelled'
              icon={ClipboardList}
              tone='primary'
            />
            <StatCard
              label='Tax and discounts'
              value={money(data.totals.tax)}
              hint={`${money(data.totals.discount)} discounts given`}
              icon={Percent}
              tone='neutral'
            />
            <StatCard
              label='Refunds'
              value={money(data.totals.refunds)}
              hint='Returned to diners'
              icon={RotateCcw}
              tone={data.totals.refunds > 0 ? 'warning' : 'neutral'}
            />
          </StatGrid>
          <Section title='Revenue by day' description='Hover a bar for the numbers'>
            <ColumnChart
              label='Revenue by day'
              tone='success'
              empty='No sales in this period.'
              points={data.daily.map((day) => ({
                key: day.date,
                label: shortDate(day.date),
                value: day.revenue,
                display: `${money(day.revenue)} · ${day.orders} orders`,
              }))}
            />
          </Section>
          <Section title='Day by day' flush>
            <ReportTable
              rows={data.daily}
              columns={dayColumns}
              rowKey={(row) => row.date}
              empty='No sales in this period'
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}

const itemColumns: Column<ItemSalesRow>[] = [
  {
    key: 'name',
    header: 'ITEM',
    cell: (row) => (
      <div className='grid min-w-0'>
        <span className='truncate font-semibold'>{row.name}</span>
        <span className='truncate text-xs text-muted-foreground'>{row.category}</span>
      </div>
    ),
  },
  { key: 'quantity', header: 'SOLD', align: 'right', cell: (row) => row.quantity },
  { key: 'revenue', header: 'REVENUE', align: 'right', cell: (row) => money(row.revenue) },
]

export function ReportsItemsView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('items', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <div className='grid gap-6 lg:grid-cols-2'>
            <Section title='Top by quantity' description='Most sold dishes'>
              <BarList
                items={data.top_by_quantity.map((row) => ({
                  key: `${row.food_item_id ?? row.name}`,
                  label: row.name,
                  value: row.quantity,
                  display: `${row.quantity} sold`,
                }))}
              />
            </Section>
            <Section title='Top by revenue' description='Dishes that earned most'>
              <BarList
                tone='success'
                items={data.top_by_revenue.map((row) => ({
                  key: `${row.food_item_id ?? row.name}`,
                  label: row.name,
                  value: row.revenue,
                  display: money(row.revenue),
                }))}
              />
            </Section>
          </div>
          <Section title='Slowest sellers' description='Sold at least once, fewest first' flush>
            <ReportTable
              rows={data.bottom_by_quantity}
              columns={itemColumns}
              rowKey={(row) => row.food_item_id ?? row.name}
              empty='Nothing sold in this period'
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}

const categoryColumns: Column<CategorySalesRow>[] = [
  { key: 'category', header: 'CATEGORY', cell: (row) => row.category },
  { key: 'quantity', header: 'SOLD', align: 'right', cell: (row) => row.quantity },
  { key: 'revenue', header: 'REVENUE', align: 'right', cell: (row) => money(row.revenue) },
  { key: 'share', header: 'SHARE', align: 'right', cell: (row) => percentText(row.share_percent) },
]

export function ReportsCategoriesView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('categories', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <Section title='Share of revenue' description='By food category'>
            <BarList
              max={100}
              empty='No sales in this period.'
              items={data.rows.map((row) => ({
                key: row.category,
                label: row.category,
                value: row.share_percent,
                display: `${percentText(row.share_percent)} · ${money(row.revenue)}`,
              }))}
            />
          </Section>
          <Section title='Categories' flush>
            <ReportTable
              rows={data.rows}
              columns={categoryColumns}
              rowKey={(row) => row.category}
              empty='No sales in this period'
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}
