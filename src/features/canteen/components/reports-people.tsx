import { CheckCircle2, Hourglass, MessageSquareWarning, Star, Timer } from 'lucide-react'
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
import { formatNumber } from '@/lib/format'
import { useCanteenReport, type ReportRange, type StaffReportRow } from '../api-people'
import { FEEDBACK_CATEGORY, humanize, money, percentText, STAFF_ROLE } from '../labels-people'
import { ReportTable } from './reports-table'

const staffColumns: Column<StaffReportRow>[] = [
  {
    key: 'name',
    header: 'STAFF',
    cell: (row) => (
      <div className='grid min-w-0'>
        <span className='truncate font-semibold'>{row.name}</span>
        <span className='text-xs text-muted-foreground'>
          {STAFF_ROLE[row.role as keyof typeof STAFF_ROLE] ?? humanize(row.role)}
        </span>
      </div>
    ),
  },
  { key: 'present', header: 'PRESENT', align: 'right', cell: (row) => row.present },
  { key: 'half', header: 'HALF DAY', align: 'right', cell: (row) => row.half_day },
  { key: 'absent', header: 'ABSENT', align: 'right', cell: (row) => row.absent },
  { key: 'leave', header: 'LEAVE', align: 'right', cell: (row) => row.leave },
  {
    key: 'rate',
    header: 'RATE',
    align: 'right',
    cell: (row) => percentText(row.attendance_rate),
  },
  { key: 'wage', header: 'WAGE COST', align: 'right', cell: (row) => money(row.wage_cost) },
]

export function ReportsStaffView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('staff', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <StatGrid>
            <StatCard
              label='Wage cost'
              value={money(data.wage_cost)}
              hint='Estimated from attendance and daily wages'
              icon={CheckCircle2}
              tone='primary'
            />
          </StatGrid>
          <Section
            title='Attendance rate'
            description='Present and half days as a share of marked days'
          >
            <BarList
              max={100}
              tone='success'
              empty='No attendance in this period.'
              items={data.rows.map((row) => ({
                key: String(row.canteen_staff_id),
                label: row.name,
                value: row.attendance_rate,
                display: percentText(row.attendance_rate),
              }))}
            />
          </Section>
          <Section title='Staff' flush>
            <ReportTable
              rows={data.rows}
              columns={staffColumns}
              rowKey={(row) => row.canteen_staff_id}
              empty='No attendance in this period'
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}

export function ReportsFeedbackView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('feedback', range)
  return (
    <ReportFrame query={query}>
      {(data) => {
        const complaints = data.complaints
        return (
          <>
            <StatGrid>
              <StatCard
                label='Average rating'
                value={data.average_rating ? `${data.average_rating} / 5` : '—'}
                hint='Feedback with a rating'
                icon={Star}
                tone='success'
              />
              <StatCard
                label='Complaints'
                value={complaints.total}
                hint={`${complaints.resolved} resolved`}
                icon={MessageSquareWarning}
                tone='primary'
              />
              <StatCard
                label='Unresolved'
                value={complaints.unresolved}
                hint='Still open or in progress'
                icon={Hourglass}
                tone={complaints.unresolved > 0 ? 'danger' : 'neutral'}
              />
              <StatCard
                label='Average resolution'
                value={
                  complaints.average_resolution_hours === null
                    ? '—'
                    : `${formatNumber(complaints.average_resolution_hours, 1)} h`
                }
                hint='From logged to resolved'
                icon={Timer}
                tone='neutral'
              />
            </StatGrid>
            <Section
              title='Average rating by day'
              description='Out of 5, hover a bar for the count'
            >
              <ColumnChart
                label='Average rating by day'
                tone='success'
                max={5}
                empty='No ratings in this period.'
                points={data.ratings_trend.map((row) => ({
                  key: row.date,
                  label: shortDate(row.date),
                  value: row.average_rating ?? 0,
                  display: `${row.average_rating ?? '—'} · ${row.count} ratings`,
                }))}
              />
            </Section>
            <Section title='By category' description='Feedback and complaints'>
              <BarList
                tone='warning'
                empty='Nothing logged in this period.'
                items={data.by_category.map((row) => ({
                  key: row.key,
                  label:
                    FEEDBACK_CATEGORY[row.key as keyof typeof FEEDBACK_CATEGORY] ??
                    humanize(row.key),
                  value: row.count,
                }))}
              />
            </Section>
          </>
        )
      }}
    </ReportFrame>
  )
}

export function ReportsProfitView({ range }: { range: ReportRange }) {
  const query = useCanteenReport('profit-summary', range)
  return (
    <ReportFrame query={query}>
      {(data) => (
        <>
          <StatGrid>
            <StatCard
              label='Profit'
              value={money(data.profit)}
              hint='Revenue less purchases, waste and wages'
              icon={CheckCircle2}
              tone={data.profit >= 0 ? 'success' : 'danger'}
            />
            <StatCard label='Revenue' value={money(data.revenue)} icon={Star} tone='primary' />
          </StatGrid>
          <Section title='Where the money went' description='Revenue against each cost'>
            <BarList
              max={Math.max(data.revenue, data.purchases + data.waste + data.wages, 1)}
              items={[
                {
                  key: 'revenue',
                  label: 'Revenue',
                  value: data.revenue,
                  display: money(data.revenue),
                  tone: 'success',
                },
                {
                  key: 'purchases',
                  label: 'Purchases received',
                  value: data.purchases,
                  display: money(data.purchases),
                  tone: 'info',
                },
                {
                  key: 'waste',
                  label: 'Waste',
                  value: data.waste,
                  display: money(data.waste),
                  tone: 'warning',
                },
                {
                  key: 'wages',
                  label: 'Wages (estimate)',
                  value: data.wages,
                  display: money(data.wages),
                  tone: 'neutral',
                },
                {
                  key: 'profit',
                  label: 'Profit',
                  value: Math.max(data.profit, 0),
                  display: money(data.profit),
                  tone: data.profit >= 0 ? 'primary' : 'danger',
                },
              ]}
            />
          </Section>
        </>
      )}
    </ReportFrame>
  )
}
