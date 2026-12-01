import { shortDate } from '@/features/hostel/components/report-helpers'
import { BarList, ColumnChart, Section, StackBar } from '@/features/hostel/components/report-parts'
import type { CanteenDashboard } from '../api-people'
import { money, SLOT_LABEL } from '../labels-people'

export function DashboardPanels({ data }: { data: CanteenDashboard }) {
  const orders = data.orders
  return (
    <>
      <div className='grid gap-6 lg:grid-cols-2'>
        <Section
          title='Revenue, last 7 days'
          description='Paid orders, hover a bar for the numbers'
        >
          <ColumnChart
            label='Revenue in the last seven days'
            points={data.revenue_last_7_days.map((day) => ({
              key: day.date,
              label: shortDate(day.date),
              value: day.revenue,
              display: `${money(day.revenue)} · ${day.orders} orders`,
            }))}
            empty='No sales in the last seven days.'
          />
        </Section>
        <Section title='Orders today' description={`${orders.total} orders on this day`}>
          <StackBar
            segments={[
              { key: 'placed', label: 'Placed', value: orders.placed, tone: 'info' },
              { key: 'preparing', label: 'Preparing', value: orders.preparing, tone: 'warning' },
              { key: 'ready', label: 'Ready', value: orders.ready, tone: 'primary' },
              { key: 'served', label: 'Served', value: orders.served, tone: 'success' },
              { key: 'cancelled', label: 'Cancelled', value: orders.cancelled, tone: 'danger' },
            ]}
          />
        </Section>
      </div>
      <div className='grid gap-6 lg:grid-cols-2'>
        <Section title='Top items' description='Most ordered dishes of the day'>
          <BarList
            empty='No orders yet.'
            items={data.top_items.map((item) => ({
              key: item.name,
              label: item.name,
              value: item.quantity,
              display: `${item.quantity} sold · ${money(item.revenue)}`,
            }))}
          />
        </Section>
        <Section title='Sales by meal slot' description='Revenue per slot'>
          <BarList
            tone='success'
            empty='No sales yet.'
            items={data.sales_by_slot.map((slot) => ({
              key: slot.slot,
              label: SLOT_LABEL[slot.slot] ?? slot.slot,
              value: slot.revenue,
              display: `${money(slot.revenue)} · ${slot.orders} orders`,
            }))}
          />
        </Section>
      </div>
    </>
  )
}
