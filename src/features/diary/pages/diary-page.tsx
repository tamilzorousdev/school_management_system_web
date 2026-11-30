import { getRouteApi, useNavigate } from '@tanstack/react-router'
import {
  AlertCircleIcon,
  CalendarIcon,
  EyeIcon,
  EyeOffIcon,
  OpenBookIcon,
  SendIcon,
} from '@/components/common/icon'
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
import { can, useMe } from '@/features/auth/api'
import { formatDate, formatDateTime } from '@/lib/format'
import {
  useDiary,
  useDiaryInsights,
  type DiaryEntry,
  type DiaryStatus,
  type DiaryType,
} from '../api'
import { DiarySheet } from '../components/diary-sheet'
import { DIARY_STATUS, DIARY_TYPE } from '../labels'
import type { DiarySearch } from '../search'

const route = getRouteApi('/_app/diary')

const SHOWN_STATUSES: DiaryStatus[] = ['published', 'hidden']
const LIMIT = 20

type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info'
const toPillTone = (tone: BadgeTone): PillTone =>
  tone === 'success' || tone === 'warning' || tone === 'danger' || tone === 'info'
    ? tone
    : 'neutral'

export function DiaryPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/diary' })
  const me = useMe().data
  const { entry: openId, ...filters } = search
  const diary = useDiary({ ...filters, limit: LIMIT })
  const insights = useDiaryInsights()
  const rows = diary.data?.items ?? []

  const setSearch = (patch: Partial<DiarySearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })
  const openEntry = (id: number | undefined) =>
    navigate({ search: (prev) => ({ ...prev, entry: id }), replace: true })
  const toggleStatus = (status: DiaryStatus) =>
    setSearch({ status: search.status === status ? undefined : status })

  useShortcut('app.refresh', () => {
    void diary.refetch()
    void insights.refetch()
  })

  const data = insights.data
  const cards: Insight[] = [
    {
      key: 'published',
      label: 'Published today',
      value: data?.published_today ?? 0,
      hint: `${data?.published ?? 0} this academic year`,
      icon: SendIcon,
      tone: 'success',
      active: search.status === 'published',
      onClick: () => toggleStatus('published'),
    },
    {
      key: 'homework',
      label: 'Homework due this week',
      value: data?.homework_due_this_week ?? 0,
      hint: 'Published homework due in 7 days',
      icon: CalendarIcon,
      tone: 'info',
      active: search.type === 'homework' && !search.status,
      onClick: () =>
        setSearch({ type: search.type === 'homework' ? undefined : 'homework', status: undefined }),
    },
    {
      key: 'hidden',
      label: 'Hidden',
      value: data?.hidden ?? 0,
      hint: 'Taken down by the office',
      icon: EyeOffIcon,
      tone: 'danger',
      active: search.status === 'hidden',
      onClick: () => toggleStatus('hidden'),
    },
  ]

  const columns: Column<DiaryEntry>[] = [
    {
      key: 'title',
      header: 'POST',
      cell: (entry) => (
        <span className='grid min-w-0 gap-1'>
          <span className='flex flex-wrap items-center gap-1.5'>
            <StatusPill
              tone={toPillTone(DIARY_TYPE[entry.type].tone)}
              label={DIARY_TYPE[entry.type].label}
            />
            <span className='text-[13px] leading-[18px] font-semibold break-words text-slate-900 dark:text-slate-100'>
              {entry.title}
            </span>
          </span>
          <span className='line-clamp-1 text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
            {entry.body}
          </span>
        </span>
      ),
    },
    {
      key: 'author',
      header: 'TEACHER → TO',
      cell: (entry) => (
        <span className='grid min-w-0'>
          <span className='text-[13px] leading-[18px] font-medium break-words text-slate-800 dark:text-slate-200'>
            {entry.author.name}
          </span>
          <span className='text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
            to {entry.target_label}
            {entry.subject ? ` · ${entry.subject.name}` : ''}
          </span>
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'POSTED',
      sortKey: 'created_at',
      hideBelow: 'lg',
      cell: (entry) => (
        <span className='grid'>
          <span className='tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
            {formatDateTime(entry.created_at)}
          </span>
          {entry.due_date && (
            <span className='text-[11.5px] leading-[16px] text-slate-400 dark:text-slate-500'>
              Due {formatDate(entry.due_date)}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'seen',
      header: 'SEEN',
      hideBelow: 'xl',
      align: 'right',
      cell: (entry) => (
        <span className='tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
          {entry.status === 'published' ? `${entry.seen_count}/${entry.recipient_count}` : '—'}
        </span>
      ),
    },
    {
      key: 'submissions',
      header: 'SUBMISSIONS',
      hideBelow: 'lg',
      align: 'right',
      cell: (entry) =>
        entry.type === 'homework' && entry.status === 'published' ? (
          <span className='tabular text-[13px] leading-[18px] font-medium text-slate-800 dark:text-slate-200'>
            {entry.submission_count ?? 0}/{entry.recipient_count}
            {Boolean(entry.graded_count) && (
              <span className='block text-[11.5px] leading-[16px] text-emerald-600 dark:text-emerald-400'>
                {entry.graded_count} graded
              </span>
            )}
          </span>
        ) : (
          <span className='text-sm text-slate-400'>—</span>
        ),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortKey: 'status',
      cell: (entry) => (
        <StatusPill
          tone={toPillTone(DIARY_STATUS[entry.status].tone)}
          label={DIARY_STATUS[entry.status].label}
        />
      ),
    },
    {
      key: 'action',
      header: 'ACTION',
      align: 'right',
      cell: (entry) => (
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label={`View ${entry.title}`}
          title='View post'
          className='text-slate-500 hover:bg-[#EAF7F0] hover:text-[#127D48] dark:text-slate-400 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400'
          onClick={(event) => {
            event.stopPropagation()
            openEntry(entry.id)
          }}
        >
          <EyeIcon className='size-4' />
        </Button>
      ),
    },
  ]

  const filtered = Boolean(search.search || search.status || search.type)

  return (
    <Page>
      <PageHeader
        eyebrow='Communication'
        title='Homework'
        description='Homework, remarks, feedback and notes teachers send to parents this academic year. They reach parents at once; hide a post here if parents should not see it.'
      />

      <InsightCards items={cards} loading={insights.isPending} />

      <ListToolbar
        summary={diary.data ? `${diary.data.total} posts` : ''}
        onClear={filtered ? () => navigate({ search: { page: 1 }, replace: true }) : undefined}
      >
        <SearchBox
          value={search.search ?? ''}
          onChange={(value) => setSearch({ search: value || undefined })}
          placeholder='Title, message or teacher'
          label='Search homework'
        />
        <FilterSelect
          id='diary-status-filter'
          label='Filter by status'
          allLabel='All statuses'
          value={search.status}
          options={SHOWN_STATUSES.map((status) => ({
            value: status,
            label: DIARY_STATUS[status].label,
          }))}
          onChange={(value) => setSearch({ status: value as DiarySearch['status'] })}
        />
        <FilterSelect
          id='diary-type-filter'
          label='Filter by type'
          allLabel='All types'
          value={search.type}
          options={(Object.keys(DIARY_TYPE) as DiaryType[]).map((type) => ({
            value: type,
            label: DIARY_TYPE[type].label,
          }))}
          onChange={(value) => setSearch({ type: value as DiarySearch['type'] })}
        />
      </ListToolbar>

      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <h2 className='font-bold'>Posts</h2>
            <SegmentedControl
              label='Filter by status'
              value={search.status ?? 'all'}
              onChange={(value) =>
                setSearch({ status: value === 'all' ? undefined : (value as DiaryStatus) })
              }
              options={[
                { value: 'all', label: 'All' },
                { value: 'published', label: 'Published' },
                { value: 'hidden', label: 'Hidden' },
              ]}
            />
          </div>
          <span className='text-xs text-muted-foreground'>
            Click a post to view details, submissions, or moderate
          </span>
        </div>

        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(entry) => entry.id}
          loading={diary.isFetching}
          error={diary.isError ? diary.error.message : null}
          onRetry={() => diary.refetch()}
          onRowClick={(entry) => openEntry(entry.id)}
          sort={{ sort: search.sort ?? 'created_at', order: search.order ?? 'desc' }}
          onSortChange={(next) => setSearch(next as Partial<DiarySearch>)}
          empty={{
            icon: filtered ? AlertCircleIcon : OpenBookIcon,
            title: filtered ? 'No posts match these filters' : 'No homework posts yet',
            description: filtered
              ? 'Try another word, or clear the filters.'
              : 'When a teacher posts homework or a remark in the Staff app, it shows up here.',
          }}
          card={(entry) => (
            <div className='table-typography grid gap-2'>
              <div className='flex items-start justify-between gap-2'>
                <span className='grid min-w-0 gap-1'>
                  <span className='flex flex-wrap items-center gap-1.5'>
                    <StatusPill
                      tone={toPillTone(DIARY_TYPE[entry.type].tone)}
                      label={DIARY_TYPE[entry.type].label}
                    />
                    <span className='text-[13px] leading-[18px] font-semibold break-words text-slate-900 dark:text-slate-100'>
                      {entry.title}
                    </span>
                  </span>
                  <span className='text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                    {entry.author.name} → {entry.target_label}
                  </span>
                </span>
                <StatusPill
                  tone={toPillTone(DIARY_STATUS[entry.status].tone)}
                  label={DIARY_STATUS[entry.status].label}
                />
              </div>
              <span className='line-clamp-2 text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
                {entry.body}
              </span>
              <span className='tabular text-[12px] leading-[16px] text-slate-400 dark:text-slate-500'>
                {formatDateTime(entry.created_at)}
              </span>
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: diary.data?.total ?? 0,
            label: 'posts',
            onPageChange: (page) => navigate({ search: (prev) => ({ ...prev, page }) }),
          }}
        />
      </Card>

      <DiarySheet
        entryId={openId ?? null}
        canModerate={can(me, 'diary.moderate')}
        onClose={() => openEntry(undefined)}
      />
    </Page>
  )
}
