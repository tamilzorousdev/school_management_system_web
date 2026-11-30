import { useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import {
  AlertCircleIcon,
  ChatBubbleDotsIcon,
  ClockIcon,
  EyeIcon,
  FlagIcon,
  MessageIcon,
  PlusIcon,
  UsersIcon,
} from '@/components/common/icon'
import { Button } from '@/components/ui/button'
import { DataTable, type Column } from '@/components/common/data-table'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { SegmentedControl } from '@/components/common/segmented-control'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Card } from '@/components/ui/card'
import { StatusPill } from '@/features/attendance/components/students-tab'
import { formatDateTime } from '@/lib/format'
import { useChatInsights, useChatThreads, type ChatThread } from '../api'
import { useAcademicYears } from '@/features/setup/api'
import { ChatThreadSheet } from '../components/chat-thread-sheet'
import { ChatGroupModal } from '../components/chat-group-modal'
import type { ChatSearch } from '../search'

const route = getRouteApi('/_app/chat')
const LIMIT = 20

export function ChatPage() {
  const [creatingGroup, setCreatingGroup] = useState(false)
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/chat' })
  const { thread: openId, year, ...filters } = search
  const threads = useChatThreads({ ...filters, academic_year_id: year, limit: LIMIT })
  const years = useAcademicYears().data ?? []
  const current = years.find((item) => item.is_current)
  const pastYears = years
    .filter((item) => current && !item.is_current && item.end_date < current.start_date)
    .sort((a, b) => b.start_date.localeCompare(a.start_date))
  const viewingPast = Boolean(year)
  const insights = useChatInsights()
  const rows = threads.data?.items ?? []

  const setSearch = (patch: Partial<ChatSearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })
  const open = (id: number | undefined) =>
    navigate({ search: (prev) => ({ ...prev, thread: id }), replace: true })

  useShortcut('app.refresh', () => {
    void threads.refetch()
    void insights.refetch()
  })

  const data = insights.data
  const cards: Insight[] = [
    {
      key: 'all',
      label: 'Conversations',
      value: data?.threads ?? 0,
      hint: 'This academic year',
      icon: ChatBubbleDotsIcon,
      tone: 'primary',
      active: !search.flagged,
      onClick: () => setSearch({ flagged: undefined }),
    },
    {
      key: 'reported',
      label: 'Reported messages',
      value: data?.open_flags ?? 0,
      hint: `${data?.hidden ?? 0} hidden so far`,
      icon: FlagIcon,
      tone: 'danger',
      active: Boolean(search.flagged),
      onClick: () => setSearch({ flagged: search.flagged ? undefined : true }),
    },
    {
      key: 'today',
      label: 'Active today',
      value: data?.active_today ?? 0,
      hint: `${data?.messages_today ?? 0} messages today`,
      icon: MessageIcon,
      tone: 'success',
    },
    {
      key: 'held',
      label: 'Waiting for office hours',
      value: data?.held ?? 0,
      hint: 'Parent messages sent after hours',
      icon: ClockIcon,
      tone: 'warning',
    },
  ]

  const columns: Column<ChatThread>[] = [
    {
      key: 'people',
      header: 'CONVERSATION',
      cell: (row) =>
        row.is_group ? (
          <span className='grid min-w-0'>
            <span className='flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold break-words text-slate-900 dark:text-slate-100'>
              <UsersIcon className='size-4 shrink-0 text-[#127D48] dark:text-emerald-400' />
              {row.title || 'Group chat'}
            </span>
            <span className='text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
              Group conversation
            </span>
          </span>
        ) : (
          <span className='grid min-w-0'>
            <span className='text-[13px] leading-[18px] font-semibold break-words text-slate-900 dark:text-slate-100'>
              {row.teacher?.name ?? '—'} ↔ {row.parent?.name ?? '—'}
            </span>
            <span className='text-[12px] leading-[16px] text-slate-500 capitalize dark:text-slate-400'>
              {row.parent?.label ?? 'Parent'}
            </span>
          </span>
        ),
    },
    {
      key: 'student',
      header: 'ABOUT',
      cell: (row) =>
        row.is_group ? (
          <span className='grid min-w-0 gap-1'>
            <span className='text-[13px] leading-[18px] font-medium break-words text-slate-800 dark:text-slate-200'>
              {row.member_count ?? 0} members
            </span>
            <StatusPill tone='info' label='Group' />
          </span>
        ) : (
          <span className='grid min-w-0'>
            <span className='text-[13px] leading-[18px] font-medium break-words text-slate-800 dark:text-slate-200'>
              {row.student?.name ?? '—'}
            </span>
            <span className='text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
              {row.class_section ?? 'Not placed'}
            </span>
          </span>
        ),
    },
    {
      key: 'last',
      header: 'LAST MESSAGE',
      sortKey: 'last_message_at',
      hideBelow: 'lg',
      cell: (row) => (
        <span className='grid min-w-0'>
          <span className='line-clamp-1 text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
            {row.last_message_preview ?? '—'}
          </span>
          <span className='tabular text-[11.5px] leading-[16px] text-slate-400 dark:text-slate-500'>
            {formatDateTime(row.last_message_at)}
          </span>
        </span>
      ),
    },
    {
      key: 'count',
      header: 'MESSAGES',
      sortKey: 'message_count',
      hideBelow: 'xl',
      align: 'right',
      cell: (row) => (
        <span className='tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
          {row.message_count}
        </span>
      ),
    },
    {
      key: 'flags',
      header: 'REPORTS',
      sortKey: 'open_flags',
      cell: (row) =>
        row.open_flags ? (
          <StatusPill tone='danger' label={`${row.open_flags} reported`} />
        ) : (
          <StatusPill tone='neutral' label='None' />
        ),
    },
    {
      key: 'action',
      header: 'ACTION',
      align: 'right',
      cell: (row) => (
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label={`View conversation ${row.title || row.student?.name || ''}`}
          title='View conversation'
          className='text-slate-500 hover:bg-[#EAF7F0] hover:text-[#127D48] dark:text-slate-400 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400'
          onClick={(event) => {
            event.stopPropagation()
            open(row.id)
          }}
        >
          <EyeIcon className='size-4' />
        </Button>
      ),
    },
  ]

  const filtered = Boolean(search.search || search.flagged || search.year)

  return (
    <Page>
      <PageHeader
        eyebrow='Communication'
        title='Chat audit'
        description='Teacher and parent conversations by academic year. Read them, handle reported messages and hide what does not belong. Every visit is recorded.'
        actions={
          <Button size='sm' onClick={() => setCreatingGroup(true)}>
            <PlusIcon className='size-4' />
            Create group
          </Button>
        }
      />

      {viewingPast && (
        <p className='rounded-lg border bg-muted/40 px-4 py-3 text-sm text-muted-foreground'>
          Archived year: these conversations are hidden from the Staff and Parent apps so every year
          starts fresh. Only the office can read them here. They are deleted for good 2 years after
          that academic year ends.
        </p>
      )}

      <InsightCards items={cards} loading={insights.isPending} />

      <ListToolbar
        summary={threads.data ? `${threads.data.total} conversations` : ''}
        onClear={filtered ? () => navigate({ search: { page: 1 }, replace: true }) : undefined}
      >
        <SearchBox
          value={search.search ?? ''}
          onChange={(value) => setSearch({ search: value || undefined })}
          placeholder='Group name, teacher, parent or student'
          label='Search conversations'
        />
        <FilterSelect
          id='chat-year-filter'
          label='Academic year'
          allLabel={current ? `This year (${current.name})` : 'This year'}
          value={year ? String(year) : undefined}
          options={pastYears.map((item) => ({
            value: String(item.id),
            label: `${item.name} (archived)`,
          }))}
          onChange={(value) =>
            setSearch({ year: value ? Number(value) : undefined, thread: undefined })
          }
        />
      </ListToolbar>

      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <h2 className='font-bold'>Conversations</h2>
            <SegmentedControl
              label='Filter conversations'
              value={search.flagged ? 'flagged' : 'all'}
              onChange={(value) => setSearch({ flagged: value === 'flagged' ? true : undefined })}
              options={[
                { value: 'all', label: 'All' },
                { value: 'flagged', label: 'Reported' },
              ]}
            />
          </div>
          <span className='text-xs text-muted-foreground'>
            Click a conversation to view messages and handle reports
          </span>
        </div>

        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          loading={threads.isFetching}
          error={threads.isError ? threads.error.message : null}
          onRetry={() => threads.refetch()}
          onRowClick={(row) => open(row.id)}
          sort={{ sort: search.sort ?? 'last_message_at', order: search.order ?? 'desc' }}
          onSortChange={(next) => setSearch(next as Partial<ChatSearch>)}
          empty={{
            icon: filtered ? AlertCircleIcon : ChatBubbleDotsIcon,
            title: filtered ? 'No conversations match' : 'No conversations yet',
            description: filtered
              ? 'Try another name, or clear the filters.'
              : 'When a teacher and a parent start chatting in the app, the conversation shows up here.',
          }}
          card={(row) => (
            <div className='table-typography grid gap-2'>
              <div className='flex items-start justify-between gap-2'>
                <span className='flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold break-words text-slate-900 dark:text-slate-100'>
                  {row.is_group ? (
                    <>
                      <UsersIcon className='size-4 shrink-0 text-[#127D48] dark:text-emerald-400' />
                      {row.title || 'Group chat'}
                    </>
                  ) : (
                    `${row.teacher?.name ?? '—'} ↔ ${row.parent?.name ?? '—'}`
                  )}
                </span>
                {row.open_flags > 0 && (
                  <StatusPill tone='danger' label={`${row.open_flags} reported`} />
                )}
              </div>
              <span className='text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                {row.is_group
                  ? `${row.member_count ?? 0} members · ${row.message_count} messages`
                  : `About ${row.student?.name ?? '—'} · ${row.message_count} messages`}
              </span>
              <span className='line-clamp-1 text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
                {row.last_message_preview ?? ''}
              </span>
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: threads.data?.total ?? 0,
            label: 'conversations',
            onPageChange: (page) => navigate({ search: (prev) => ({ ...prev, page }) }),
          }}
        />
      </Card>

      <ChatThreadSheet threadId={openId ?? null} onClose={() => open(undefined)} />

      <ChatGroupModal
        open={creatingGroup}
        onClose={() => setCreatingGroup(false)}
        onCreated={(id) => open(id)}
      />
    </Page>
  )
}
