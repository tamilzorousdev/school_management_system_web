import { CalendarIcon, Utensils } from 'lucide-react'
import { MessageIcon } from '@/components/common/icon'
import { DataTable, type Column } from '@/components/common/data-table'
import { StatCard } from '@/components/common/display'
import { useMessReport, type MessMeal, type ReportParams } from '../api-reports'
import { MEAL } from './mess-helpers'
import { decimal } from './report-helpers'
import { BarList, CardFacts, ReportFrame, Section, StatGrid } from './report-parts'

const rating = (value: number | null) => (value === null ? '—' : `${value}/5`)

const columns: Column<MessMeal>[] = [
  {
    key: 'meal',
    header: 'MEAL',
    cell: (row) => <span className='font-semibold'>{MEAL[row.meal] ?? row.meal}</span>,
  },
  {
    key: 'feedback',
    header: 'FEEDBACK',
    align: 'right',
    cell: (row) => `${rating(row.feedback_average)} (${row.feedback_count})`,
  },
]

export function MessReportView({ params }: { params: ReportParams }) {
  const query = useMessReport(params)
  return (
    <ReportFrame query={query} module='mess'>
      {(data) => (
        <>
          <StatGrid>
            <StatCard
              label='Feedback'
              value={rating(data.feedback_average)}
              hint={`${data.feedback_count} ratings`}
              icon={MessageIcon}
              tone='neutral'
            />
            <StatCard
              label='Skip requests'
              value={data.meal_skips}
              hint='Overlapping the period, cancelled left out'
              icon={CalendarIcon}
              tone='neutral'
            />
          </StatGrid>

          <Section title='By meal' flush>
            <DataTable
              rows={data.meals}
              columns={columns}
              rowKey={(row) => row.meal}
              empty={{ icon: Utensils, title: 'No meals in this period' }}
              card={(row) => (
                <div className='grid gap-2'>
                  <span className='font-semibold'>{MEAL[row.meal] ?? row.meal}</span>
                  <CardFacts items={[{ label: 'Feedback', value: rating(row.feedback_average) }]} />
                </div>
              )}
            />
          </Section>

          <div className='grid gap-6 lg:grid-cols-2'>
            <Section title='Feedback by meal' description='Average out of 5'>
              <BarList
                max={5}
                tone='warning'
                items={data.meals.map((row) => ({
                  key: row.meal,
                  label: MEAL[row.meal] ?? row.meal,
                  value: row.feedback_average ?? 0,
                  display: `${decimal(row.feedback_average)} · ${row.feedback_count} ratings`,
                }))}
              />
            </Section>
          </div>
        </>
      )}
    </ReportFrame>
  )
}
