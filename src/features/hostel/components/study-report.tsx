import { Link } from '@tanstack/react-router'
import { CircleOff } from 'lucide-react'
import { ChartBarIcon } from '@/components/common/icon'
import { DataTable, type Column } from '@/components/common/data-table'
import { DatePicker } from '@/components/common/date-picker'
import { ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { useStudyReport, type StudyReportRow } from '../api-duty'
import { studentLine } from '../labels'
import type { StudySearch } from '../search-life'
import { percentTone } from './duty-helpers'
import { shiftDate, todayIso } from './leave-helpers'

const LIMIT = 20

export function StudyReportTab({
  search,
  onChange,
  onPageChange,
}: {
  search: StudySearch
  onChange: (patch: Partial<StudySearch>) => void
  onPageChange: (page: number) => void
}) {
  const today = todayIso()
  const end = search.to ?? today
  const start = search.from ?? shiftDate(end, -29)
  const report = useStudyReport({
    page: search.page,
    limit: LIMIT,
    search: search.search,
    sort: search.sort ?? 'class',
    order: search.order ?? 'asc',
    hostel_id: search.hostel_id,
    from: start,
    to: end,
  })
  const filtered = Boolean(search.search || search.from || search.to)

  const columns: Column<StudyReportRow>[] = [
    {
      key: 'student',
      header: 'STUDENT',
      sortKey: 'name',
      cell: (row) => <StudentLink row={row} />,
    },
    {
      key: 'class',
      header: 'CLASS',
      sortKey: 'class',
      hideBelow: 'lg',
      cell: (row) => (
        <span className='text-sm'>
          {[row.student.class_name, row.student.section_name].filter(Boolean).join(' ') || '—'}
        </span>
      ),
    },
    {
      key: 'hostel',
      header: 'HOSTEL',
      hideBelow: 'xl',
      cell: (row) => <span className='text-sm'>{row.hostel_name}</span>,
    },
    {
      key: 'sessions',
      header: 'SESSIONS',
      sortKey: 'sessions',
      align: 'right',
      cell: (row) => <span className='tabular'>{row.sessions}</span>,
    },
    {
      key: 'present',
      header: 'PRESENT',
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => <span className='tabular'>{row.present}</span>,
    },
    {
      key: 'late',
      header: 'LATE',
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => <span className='tabular'>{row.late}</span>,
    },
    {
      key: 'absent',
      header: 'ABSENT',
      sortKey: 'absent',
      align: 'right',
      cell: (row) => (
        <span className={row.absent ? 'tabular font-semibold text-destructive' : 'tabular'}>
          {row.absent}
        </span>
      ),
    },
    {
      key: 'excused',
      header: 'EXCUSED',
      align: 'right',
      hideBelow: 'xl',
      cell: (row) => <span className='tabular'>{row.excused}</span>,
    },
    {
      key: 'percent',
      header: 'ATTENDANCE',
      sortKey: 'percent',
      align: 'right',
      cell: (row) => <PercentBadge row={row} />,
    },
  ]

  return (
    <Card className='overflow-hidden'>
      <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
        <h2 className='font-bold'>Study hall report</h2>
      </div>
      <ListToolbar
        compact
        summary={report.data ? `${report.data.total} residents` : ''}
        onClear={
          filtered
            ? () => onChange({ search: undefined, from: undefined, to: undefined })
            : undefined
        }
      >
        <SearchBox
          value={search.search ?? ''}
          onChange={(value) => onChange({ search: value || undefined })}
          placeholder='Search name or admission number'
          label='Search residents'
          compact
          showShortcut={false}
        />
        <DatePicker
          id='study-report-from'
          value={start}
          max={end}
          clearable={false}
          className='w-full sm:w-44'
          onChange={(value: string) => onChange({ from: value || undefined, to: end })}
        />
        <span className='text-xs text-muted-foreground'>to</span>
        <DatePicker
          id='study-report-to'
          value={end}
          min={start}
          max={today}
          clearable={false}
          className='w-full sm:w-44'
          onChange={(value: string) => onChange({ from: start, to: value || undefined })}
        />
      </ListToolbar>
      <DataTable
        rows={report.data?.items ?? []}
        columns={columns}
        rowKey={(row) => row.admission_id}
        loading={report.isFetching}
        error={report.isError ? report.error.message : null}
        onRetry={() => report.refetch()}
        sort={{ sort: search.sort ?? 'class', order: search.order ?? 'asc' }}
        onSortChange={(next) => onChange({ sort: next.sort, order: next.order })}
        empty={{
          icon: filtered ? CircleOff : ChartBarIcon,
          title: filtered ? 'No residents match' : 'No residents',
          description: filtered
            ? 'Try another search or clear the filters.'
            : 'Residents staying in the hostel appear here with their study attendance.',
        }}
        card={(row) => (
          <div className='table-typography grid gap-2'>
            <div className='flex items-start justify-between gap-2'>
              <StudentLink row={row} />
              <PercentBadge row={row} />
            </div>
            <span className='tabular text-xs text-muted-foreground'>
              {row.sessions} sessions · {row.present} present · {row.late} late · {row.absent}{' '}
              absent · {row.excused} excused
            </span>
          </div>
        )}
        pagination={{
          page: search.page,
          limit: LIMIT,
          total: report.data?.total ?? 0,
          label: 'residents',
          onPageChange,
        }}
      />
    </Card>
  )
}

function StudentLink({ row }: { row: StudyReportRow }) {
  return (
    <div className='grid min-w-0 gap-0.5'>
      <Link
        to='/hostel/residents/$admissionId'
        params={{ admissionId: String(row.admission_id) }}
        search={{ tab: 'overview' }}
        className='truncate font-semibold hover:text-primary hover:underline'
      >
        {row.student.name}
      </Link>
      <span className='truncate text-xs text-muted-foreground'>{studentLine(row.student)}</span>
    </div>
  )
}

function PercentBadge({ row }: { row: StudyReportRow }) {
  if (!row.sessions) return <span className='text-xs text-muted-foreground'>No sessions</span>
  return <Badge tone={percentTone(row.percent)}>{row.percent}%</Badge>
}
