import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Radio, UserX, Video } from 'lucide-react'
import { AlertCircleIcon, CalendarIcon, EyeIcon } from '@/components/common/icon'
import { DataTable, type Column } from '@/components/common/data-table'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { SegmentedControl } from '@/components/common/segmented-control'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import type { BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { StatusPill } from '@/features/attendance/components/students-tab'
import { formatDateTime, formatTime } from '@/lib/format'
import { useMeetingInsights, useMeetings, type Meeting, type MeetingStatus } from '../api'
import { MeetingPeople } from '../components/meeting-people'
import { MeetingSheet } from '../components/meeting-sheet'
import { durationLabel, MEETING_RESPONSE, MEETING_STATUS } from '../labels'
import type { MeetingsSearch } from '../search'

const route = getRouteApi('/_app/meetings')
const LIMIT = 20

type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info'
const toPillTone = (tone: BadgeTone): PillTone =>
  tone === 'success' || tone === 'warning' || tone === 'danger' || tone === 'info'
    ? tone
    : 'neutral'

export function MeetingsPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/meetings' })
  const { meeting: openId, ...filters } = search
  const meetings = useMeetings({ ...filters, limit: LIMIT })
  const insights = useMeetingInsights()
  const rows = meetings.data?.items ?? []

  const setSearch = (patch: Partial<MeetingsSearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })
  const openMeeting = (id: number | undefined) =>
    navigate({ search: (prev) => ({ ...prev, meeting: id }), replace: true })

  useShortcut('app.refresh', () => {
    void meetings.refetch()
    void insights.refetch()
  })

  const data = insights.data
  const toggleStatus = (status: MeetingStatus) =>
    setSearch({ status: search.status === status ? undefined : status, when: undefined })
  const cards: Insight[] = [
    {
      key: 'today',
      label: 'Today',
      value: data?.today ?? 0,
      hint: `${data?.total ?? 0} booked in all`,
      icon: CalendarIcon,
      tone: 'primary',
      active: search.when === 'today',
      onClick: () =>
        setSearch({ when: search.when === 'today' ? undefined : 'today', status: undefined }),
    },
    {
      key: 'upcoming',
      label: 'Coming up',
      value: data?.upcoming ?? 0,
      hint: 'Booked and not started',
      icon: CalendarIcon,
      tone: 'info',
      active: search.when === 'upcoming',
      onClick: () =>
        setSearch({ when: search.when === 'upcoming' ? undefined : 'upcoming', status: undefined }),
    },
    {
      key: 'live',
      label: 'Live now',
      value: data?.live ?? 0,
      hint: `${data?.time_exceeded ?? 0} over time · ${data?.completed ?? 0} completed`,
      icon: Radio,
      tone: 'success',
      active: search.status === 'in_progress',
      onClick: () => toggleStatus('in_progress'),
    },
    {
      key: 'missed',
      label: 'Missed',
      value: data?.missed ?? 0,
      hint: `Nobody joined · ${data?.cancelled ?? 0} cancelled`,
      icon: UserX,
      tone: 'warning',
      active: search.status === 'missed',
      onClick: () => toggleStatus('missed'),
    },
  ]

  const columns: Column<Meeting>[] = [
    {
      key: 'when',
      header: 'WHEN',
      sortKey: 'scheduled_at',
      cell: (meeting) => (
        <span className='grid'>
          <span className='tabular text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
            {formatDateTime(meeting.scheduled_at)}
          </span>
          <span className='tabular text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
            to {formatTime(meeting.ends_at)} · {durationLabel(meeting.duration_minutes)}
          </span>
        </span>
      ),
    },
    {
      key: 'people',
      header: 'FROM → TO',
      cell: (meeting) => <MeetingPeople meeting={meeting} />,
    },
    {
      key: 'student',
      header: 'STUDENT',
      cell: (meeting) => (
        <span className='grid min-w-0'>
          <span className='truncate text-[13px] leading-[18px] font-medium text-slate-800 dark:text-slate-200'>
            {meeting.student.name}
          </span>
          <span className='text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
            {meeting.student.class_section ?? 'Not placed'}
          </span>
        </span>
      ),
    },
    {
      key: 'title',
      header: 'TOPIC',
      sortKey: 'title',
      hideBelow: 'xl',
      cell: (meeting) => (
        <span className='line-clamp-2 text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
          {meeting.title}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortKey: 'status',
      cell: (meeting) => <StatusBadge meeting={meeting} />,
    },
    {
      key: 'call',
      header: 'CALL',
      hideBelow: 'lg',
      align: 'right',
      cell: (meeting) => (
        <span className='tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
          {durationLabel(meeting.call_minutes)}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'ACTION',
      align: 'right',
      cell: (meeting) => (
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label={`View meeting ${meeting.title}`}
          title='View meeting'
          className='text-slate-500 hover:bg-[#EAF7F0] hover:text-[#127D48] dark:text-slate-400 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400'
          onClick={(event) => {
            event.stopPropagation()
            openMeeting(meeting.id)
          }}
        >
          <EyeIcon className='size-4' />
        </Button>
      ),
    },
  ]

  const filtered = Boolean(search.search || search.status || search.when || search.scheduled_by)

  return (
    <Page>
      <PageHeader
        eyebrow='Communication'
        title='Meetings'
        description='Video meetings between teachers and parents. They are booked and joined in the mobile app; this page shows who booked whom, when, and how the call went.'
      />

      <InsightCards items={cards} loading={insights.isPending} />

      <ListToolbar
        summary={meetings.data ? `${meetings.data.total} meetings` : ''}
        onClear={filtered ? () => navigate({ search: { page: 1 }, replace: true }) : undefined}
      >
        <SearchBox
          value={search.search ?? ''}
          onChange={(value) => setSearch({ search: value || undefined })}
          placeholder='Topic, teacher, parent or student'
          label='Search meetings'
        />
        <FilterSelect
          id='status-filter'
          label='Filter by status'
          allLabel='All statuses'
          value={search.status}
          options={(Object.keys(MEETING_STATUS) as MeetingStatus[]).map((status) => ({
            value: status,
            label: MEETING_STATUS[status].label,
          }))}
          onChange={(value) =>
            setSearch({ status: value as MeetingsSearch['status'], when: undefined })
          }
        />
        <FilterSelect
          id='booked-by-filter'
          label='Filter by who booked'
          allLabel='Booked by anyone'
          value={search.scheduled_by}
          options={[
            { value: 'teacher', label: 'Booked by a teacher' },
            { value: 'parent', label: 'Booked by a parent' },
          ]}
          onChange={(value) =>
            setSearch({ scheduled_by: value as MeetingsSearch['scheduled_by'] })
          }
        />
      </ListToolbar>

      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <h2 className='font-bold'>Meetings</h2>
            <SegmentedControl
              label='Filter by time'
              value={search.when ?? 'all'}
              onChange={(value) =>
                setSearch({
                  when: value === 'all' ? undefined : (value as MeetingsSearch['when']),
                  status: undefined,
                })
              }
              options={[
                { value: 'all', label: 'All' },
                { value: 'today', label: 'Today' },
                { value: 'upcoming', label: 'Coming up' },
              ]}
            />
          </div>
          <span className='text-xs text-muted-foreground'>
            Click a meeting to view participants and call summary
          </span>
        </div>

        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(meeting) => meeting.id}
          loading={meetings.isFetching}
          error={meetings.isError ? meetings.error.message : null}
          onRetry={() => meetings.refetch()}
          onRowClick={(meeting) => openMeeting(meeting.id)}
          sort={{ sort: search.sort ?? 'scheduled_at', order: search.order ?? 'desc' }}
          onSortChange={(next) => setSearch(next as Partial<MeetingsSearch>)}
          empty={{
            icon: filtered ? AlertCircleIcon : Video,
            title: filtered ? 'No meetings match these filters' : 'No meetings yet',
            description: filtered
              ? 'Try another name, or clear the filters.'
              : 'When a teacher or a parent books a video meeting in the app, it shows up here.',
          }}
          card={(meeting) => (
            <div className='table-typography grid gap-2'>
              <div className='flex items-start justify-between gap-2'>
                <span className='grid min-w-0'>
                  <span className='truncate text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
                    {meeting.title}
                  </span>
                  <span className='tabular text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                    {formatDateTime(meeting.scheduled_at)} ·{' '}
                    {durationLabel(meeting.duration_minutes)}
                  </span>
                </span>
                <StatusBadge meeting={meeting} />
              </div>
              <MeetingPeople meeting={meeting} />
              <span className='text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                About {meeting.student.name}
                {meeting.student.class_section ? ` · ${meeting.student.class_section}` : ''}
              </span>
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: meetings.data?.total ?? 0,
            label: 'meetings',
            onPageChange: (page) => navigate({ search: (prev) => ({ ...prev, page }) }),
          }}
        />
      </Card>

      <MeetingSheet meetingId={openId ?? null} onClose={() => openMeeting(undefined)} />
    </Page>
  )
}

function StatusBadge({ meeting }: { meeting: Meeting }) {
  const status = MEETING_STATUS[meeting.status]
  const reply = MEETING_RESPONSE[meeting.response]
  return (
    <span className='flex flex-wrap gap-1'>
      <StatusPill tone={toPillTone(status.tone)} label={status.label} />
      {meeting.status === 'scheduled' && (
        <StatusPill
          tone={toPillTone(reply.tone)}
          label={reply.label}
          title={meeting.response_note ?? undefined}
        />
      )}
    </span>
  )
}
