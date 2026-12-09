import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { FileSpreadsheet, ShieldAlert } from 'lucide-react'
import { DatePicker } from '@/components/common/date-picker'
import { EmptyState, ErrorState } from '@/components/common/display'
import { ListToolbar } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { PageTabs } from '@/components/common/page-tabs'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { can, useMe } from '@/features/auth/api'
import { shiftDate, todayIso } from '@/features/hostel/components/leave-helpers'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { cn } from '@/lib/utils'
import {
  CANTEEN_REPORT_NAMES,
  canteenPeopleApi,
  canteenPeopleKeys,
  type CanteenReportName,
  type ReportRange,
} from '../api-people'
import { ReportsView } from '../components/reports-view'
import { MAX_REPORT_DAYS, REPORT_META } from '../labels-people'
import type { CanteenReportsSearch } from '../search-reports'

const route = getRouteApi('/_app/canteen/reports')

const DAY_MS = 86_400_000
const DEFAULT_DAYS = 30

export function CanteenReportsPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/canteen/reports' })
  const queryClient = useQueryClient()
  const me = useMe().data
  const allowed = can(me, 'canteen.reports')
  const [exporting, setExporting] = useState(false)

  const today = todayIso()
  const to = search.to ?? today
  const from = search.from ?? shiftDate(to, -(DEFAULT_DAYS - 1))
  const report = search.tab
  const meta = REPORT_META[report]
  const days = Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1
  const rangeError =
    days < 1
      ? 'The start date must not be after the end date.'
      : days > MAX_REPORT_DAYS
        ? `Pick at most ${MAX_REPORT_DAYS} days.`
        : null
  const range: ReportRange = { from, to }
  const filtered = Boolean(search.from || search.to)

  const setSearch = (patch: Partial<CanteenReportsSearch>) =>
    void navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })

  useShortcut(
    'app.refresh',
    () => void queryClient.invalidateQueries({ queryKey: canteenPeopleKeys.all })
  )

  if (me && !allowed) {
    return (
      <Page>
        <PageHeader eyebrow='Canteen' title='Canteen reports' />
        <EmptyState
          icon={ShieldAlert}
          title='No access to canteen reports'
          description='Ask the school admin for the canteen reports permission.'
        />
      </Page>
    )
  }

  const exportSales = async () => {
    setExporting(true)
    try {
      await canteenPeopleApi.exportSales(range)
    } catch (error) {
      alerts.error(toApiError(error).message)
    } finally {
      setExporting(false)
    }
  }

  const tabs = CANTEEN_REPORT_NAMES.map((value) => ({
    value,
    label: REPORT_META[value].label,
    icon: REPORT_META[value].icon,
  }))

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Canteen reports'
        description='Sales, items, wallet, stock, purchases, waste, staff and feedback for any date range.'
        actions={
          report === 'sales' ? (
            <Button
              variant='outline'
              loading={exporting}
              disabled={Boolean(rangeError)}
              onClick={() => void exportSales()}
            >
              <FileSpreadsheet />
              Export CSV
            </Button>
          ) : undefined
        }
      />

      <Card className='overflow-hidden'>
        <ListToolbar
          summary={rangeError ? undefined : `${days} ${days === 1 ? 'day' : 'days'}`}
          onClear={
            filtered ? () => void navigate({ search: { tab: report }, replace: true }) : undefined
          }
        >
          <label className='flex w-full items-center gap-2 text-xs text-muted-foreground sm:w-auto'>
            <span className='w-10 shrink-0 sm:w-auto'>From</span>
            <DatePicker
              id='canteen-reports-from'
              value={from}
              max={to}
              clearable={Boolean(search.from)}
              className='h-9 sm:w-40'
              onChange={(value: string) => setSearch({ from: value || undefined })}
            />
          </label>
          <label className='flex w-full items-center gap-2 text-xs text-muted-foreground sm:w-auto'>
            <span className='w-10 shrink-0 sm:w-auto'>To</span>
            <DatePicker
              id='canteen-reports-to'
              value={to}
              min={from}
              align='end'
              clearable={Boolean(search.to)}
              className='h-9 sm:w-40'
              onChange={(value: string) => setSearch({ to: value || undefined })}
            />
          </label>
        </ListToolbar>
      </Card>

      <div className='grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]'>
        <div className='min-w-0 lg:hidden'>
          <PageTabs
            label='Reports'
            tabs={tabs}
            value={report}
            onChange={(tab: CanteenReportName) => setSearch({ tab })}
          />
        </div>

        <nav aria-label='Reports' className='hidden lg:block'>
          <ul className='sticky top-20 grid gap-1'>
            {CANTEEN_REPORT_NAMES.map((value) => {
              const item = REPORT_META[value]
              const active = value === report
              return (
                <li key={value}>
                  <button
                    type='button'
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setSearch({ tab: value })}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                      active ? 'bg-primary/10' : 'hover:bg-muted'
                    )}
                  >
                    <item.icon
                      className={cn(
                        'mt-0.5 size-4 shrink-0',
                        active ? 'text-primary' : 'text-muted-foreground'
                      )}
                    />
                    <span className='grid min-w-0 flex-1 gap-0.5'>
                      <span className='text-sm font-semibold'>{item.label}</span>
                      <span className='text-xs text-muted-foreground'>{item.description}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <section className='grid min-w-0 content-start gap-6'>
          <div className='grid gap-0.5'>
            <h2 className='flex items-center gap-2 text-lg font-bold'>
              <meta.icon className='size-5 text-primary' />
              {meta.label}
            </h2>
            <p className='text-sm text-muted-foreground'>{meta.description}</p>
          </div>
          {rangeError ? (
            <ErrorState message={rangeError} />
          ) : (
            <ReportsView report={report} range={range} />
          )}
        </section>
      </div>
    </Page>
  )
}
