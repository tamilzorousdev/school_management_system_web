import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { FileSpreadsheet } from 'lucide-react'
import { ChartBarIcon } from '@/components/common/icon'
import { DateRangePicker } from '@/components/common/date-range-picker'
import { EmptyState } from '@/components/common/display'
import { ListToolbar } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { can, useMe } from '@/features/auth/api'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { downloadFile } from '@/lib/files'
import { cn } from '@/lib/utils'
import { useHostelModules, type EnabledModules } from '../api'
import { reportExportPath, reportKeys, type ReportParams } from '../api-reports'
import { ModuleOffState } from '../components/hostel-life-tabs'
import { HostelSelect } from '../components/pickers'
import { AttendanceReportView } from '../components/report-attendance'
import { ComplaintsReportView } from '../components/report-complaints'
import { DisciplineReportView } from '../components/report-discipline'
import { FeesReportView } from '../components/report-fees'
import { HealthReportView } from '../components/report-health'
import {
  defaultRange,
  isExportable,
  REPORT_META,
  SNAPSHOT_REPORTS,
} from '../components/report-helpers'
import { LeavesReportView } from '../components/report-leaves'
import { MessReportView } from '../components/report-mess'
import { OccupancyReportView } from '../components/report-occupancy'
import { SummaryReportView } from '../components/report-summary'
import { VisitorsReportView } from '../components/report-visitors'
import { HOSTEL_REPORTS, type HostelReport, type HostelReportsSearch } from '../search'

const route = getRouteApi('/_app/hostel/reports')

const DAY_MS = 86_400_000
const MAX_DAYS = 366

const isOff = (report: HostelReport, enabled?: EnabledModules) => {
  const module = REPORT_META[report].module
  return Boolean(module && enabled && enabled[module] === false)
}

export function HostelReportsPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/hostel/reports' })
  const queryClient = useQueryClient()
  const me = useMe().data
  const allowed = can(me, 'hostel.reports')
  const modules = useHostelModules(allowed)
  const [exporting, setExporting] = useState(false)

  const fallback = defaultRange()
  const from = search.from ?? fallback.from
  const to = search.to ?? fallback.to
  const report = search.report
  const meta = REPORT_META[report]
  const snapshot = SNAPSHOT_REPORTS.includes(report)
  const enabled = modules.data?.enabled_modules
  const days = Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1
  const rangeParams: ReportParams = { hostel_id: search.hostel_id, from, to }
  const snapshotParams: ReportParams = { hostel_id: search.hostel_id }
  const filtered = Boolean(search.hostel_id || search.from || search.to)

  const setSearch = (patch: Partial<HostelReportsSearch>) =>
    void navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })

  useShortcut('app.refresh', () => void queryClient.invalidateQueries({ queryKey: reportKeys.all }))

  if (me && !allowed) {
    return (
      <Page>
        <PageHeader eyebrow='Hostel' title='Hostel reports' />
        <EmptyState
          icon={ChartBarIcon}
          title='No access to hostel reports'
          description='Ask the school admin for the hostel reports permission.'
        />
      </Page>
    )
  }

  const exportReport = async () => {
    if (!isExportable(report)) return
    setExporting(true)
    try {
      await downloadFile(
        reportExportPath(report),
        snapshot ? `hostel-${report}.xlsx` : `hostel-${report}-${from}-to-${to}.xlsx`,
        { ...(snapshot ? snapshotParams : rangeParams) }
      )
    } catch (error) {
      alerts.error(toApiError(error).message)
    } finally {
      setExporting(false)
    }
  }

  const summary = snapshot
    ? report === 'fees'
      ? 'Academic year being viewed · dates do not apply'
      : 'Snapshot of right now · dates do not apply'
    : `${days} ${days === 1 ? 'day' : 'days'}`

  return (
    <Page>
      <PageHeader
        eyebrow='Hostel'
        title='Hostel reports'
        description='Occupancy, roll call, leave, visitors, fees, discipline, complaints, mess and health in one place.'
        actions={
          isExportable(report) ? (
            <Button variant='outline' loading={exporting} onClick={() => void exportReport()}>
              <FileSpreadsheet />
              Export to Excel
            </Button>
          ) : undefined
        }
      />

      <nav aria-label='Reports' className='rounded-xl border bg-muted/40 p-1'>
        <ul className='flex flex-wrap items-center gap-1'>
          {HOSTEL_REPORTS.map((value) => {
            const item = REPORT_META[value]
            const active = value === report
            const off = isOff(value, enabled)
            return (
              <li key={value}>
                <button
                  type='button'
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setSearch({ report: value })}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                    active
                      ? 'bg-background text-primary shadow-xs ring-1 ring-border/60'
                      : 'text-muted-foreground hover:bg-background/60 hover:text-foreground'
                  )}
                >
                  <item.icon className='size-3.5 shrink-0' />
                  <span>{item.label}</span>
                  {off && (
                    <span className='rounded bg-muted px-1 py-0.5 text-[10px] font-medium text-muted-foreground'>
                      Off
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <Card className='overflow-hidden'>
        <ListToolbar
          compact
          className='border-b-0 px-3.5 py-2.5'
          summary={summary}
          onClear={
            filtered ? () => void navigate({ search: { report }, replace: true }) : undefined
          }
        >
          <HostelSelect
            id='reports-hostel'
            allLabel='All hostels'
            size='sm'
            className='border-[#DFE4E1] dark:border-border'
            value={search.hostel_id ? String(search.hostel_id) : undefined}
            onChange={(value) => setSearch({ hostel_id: value ? Number(value) : undefined })}
          />
          <DateRangePicker
            id='reports-date-range'
            size='sm'
            value={{ from, to }}
            placeholder='Date range'
            align='start'
            disabled={snapshot}
            clearable={Boolean(search.from || search.to)}
            className='w-full border-[#DFE4E1] sm:w-auto dark:border-border'
            onChange={(range) =>
              setSearch({ from: range.from || undefined, to: range.to || undefined })
            }
          />
          {!snapshot && days > MAX_DAYS && (
            <Badge tone='danger'>Pick at most {MAX_DAYS} days</Badge>
          )}
        </ListToolbar>
      </Card>

      <section className='grid min-w-0 content-start gap-5'>
        <div className='flex items-center gap-2.5'>
          <span className='flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary'>
            <meta.icon className='size-5' />
          </span>
          <div className='grid gap-0.5'>
            <h2 className='text-lg font-bold leading-tight'>{meta.label}</h2>
            <p className='text-sm text-muted-foreground'>{meta.description}</p>
          </div>
        </div>
        {meta.module && isOff(report, enabled) ? (
          <ModuleOffState module={meta.module} />
        ) : (
          <ReportView
            report={report}
            rangeParams={rangeParams}
            snapshotParams={snapshotParams}
            onOpen={(value) => setSearch({ report: value })}
          />
        )}
      </section>
    </Page>
  )
}

function ReportView({
  report,
  rangeParams,
  snapshotParams,
  onOpen,
}: {
  report: HostelReport
  rangeParams: ReportParams
  snapshotParams: ReportParams
  onOpen: (report: HostelReport) => void
}) {
  switch (report) {
    case 'summary':
      return <SummaryReportView params={rangeParams} onOpen={onOpen} />
    case 'occupancy':
      return <OccupancyReportView params={snapshotParams} />
    case 'attendance':
      return <AttendanceReportView params={rangeParams} />
    case 'leaves':
      return <LeavesReportView params={rangeParams} />
    case 'visitors':
      return <VisitorsReportView params={rangeParams} />
    case 'fees':
      return <FeesReportView params={snapshotParams} />
    case 'discipline':
      return <DisciplineReportView params={rangeParams} />
    case 'complaints':
      return <ComplaintsReportView params={rangeParams} />
    case 'mess':
      return <MessReportView params={rangeParams} />
    case 'health':
      return <HealthReportView params={rangeParams} />
  }
}
