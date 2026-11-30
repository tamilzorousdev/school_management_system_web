import { useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CalendarIcon,
  EditIcon,
  EyeIcon,
  MegaphoneIcon,
  PlusIcon,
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
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  useAnnouncementInsights,
  useAnnouncements,
  type Announcement,
  type AnnouncementAudience,
  type AnnouncementStatus,
} from '../api'
import { AnnouncementForm } from '../components/announcement-form'
import { AnnouncementSheet } from '../components/announcement-sheet'
import { ANNOUNCEMENT_STATUS, AUDIENCE_LABEL } from '../labels'
import type { AnnouncementsSearch } from '../search'

const route = getRouteApi('/_app/announcements')
const LIMIT = 20

type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info'
const toPillTone = (tone: BadgeTone): PillTone =>
  tone === 'success' || tone === 'warning' || tone === 'danger' || tone === 'info'
    ? tone
    : 'neutral'

function PercentPill({ value }: { value: number }) {
  const pillClass =
    value >= 75
      ? 'bg-[#ECFDF5] text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-300'
      : value >= 40
        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-tight tabular-nums',
        pillClass
      )}
    >
      {value}%
    </span>
  )
}

export function AnnouncementsPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/announcements' })
  const me = useMe().data
  const canManage = can(me, 'announcements.manage')
  const { announcement: openId, ...filters } = search
  const list = useAnnouncements({ ...filters, limit: LIMIT })
  const insights = useAnnouncementInsights()
  const rows = list.data?.items ?? []
  const [editing, setEditing] = useState<Announcement | null | undefined>(undefined)

  const setSearch = (patch: Partial<AnnouncementsSearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })
  const open = (id: number | undefined) =>
    navigate({ search: (prev) => ({ ...prev, announcement: id }), replace: true })
  const toggleStatus = (status: AnnouncementStatus) =>
    setSearch({ status: search.status === status ? undefined : status, priority: undefined })

  useShortcut('app.refresh', () => {
    void list.refetch()
    void insights.refetch()
  })

  const data = insights.data
  const cards: Insight[] = [
    {
      key: 'published',
      label: 'Published',
      value: data?.published ?? 0,
      hint: `${data?.average_read_percent ?? 0}% read on average`,
      icon: MegaphoneIcon,
      tone: 'success',
      active: search.status === 'published' && !search.priority,
      onClick: () => toggleStatus('published'),
    },
    {
      key: 'scheduled',
      label: 'Scheduled',
      value: data?.scheduled ?? 0,
      hint: 'Will go out by themselves',
      icon: CalendarIcon,
      tone: 'info',
      active: search.status === 'scheduled',
      onClick: () => toggleStatus('scheduled'),
    },
    {
      key: 'drafts',
      label: 'Drafts',
      value: data?.drafts ?? 0,
      hint: `${data?.archived ?? 0} archived`,
      icon: EditIcon,
      tone: 'neutral',
      active: search.status === 'draft',
      onClick: () => toggleStatus('draft'),
    },
    {
      key: 'urgent',
      label: 'Urgent and live',
      value: data?.urgent_live ?? 0,
      hint: 'SMS when push fails',
      icon: AlertTriangleIcon,
      tone: 'danger',
      active: search.priority === 'urgent',
      onClick: () =>
        setSearch({
          priority: search.priority === 'urgent' ? undefined : 'urgent',
          status: search.priority === 'urgent' ? undefined : 'published',
        }),
    },
  ]

  const columns: Column<Announcement>[] = [
    {
      key: 'title',
      header: 'ANNOUNCEMENT ⇅',
      sortKey: 'title',
      cell: (row) => (
        <span className='grid min-w-0 gap-1'>
          <span className='flex flex-wrap items-center gap-1.5'>
            {row.priority === 'urgent' && <StatusPill tone='danger' label='Urgent' />}
            <span className='text-[13px] leading-[18px] font-semibold break-words text-slate-900 dark:text-slate-100'>
              {row.title}
            </span>
          </span>
          <span className='line-clamp-1 text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
            {row.body}
          </span>
        </span>
      ),
    },
    {
      key: 'audience',
      header: 'SENT TO',
      cell: (row) => (
        <span className='text-[13px] leading-[18px] break-words text-slate-700 dark:text-slate-300'>
          {row.audience_label}
        </span>
      ),
    },
    {
      key: 'when',
      header: 'WHEN',
      sortKey: 'published_at',
      hideBelow: 'lg',
      cell: (row) => (
        <span className='tabular text-[13px] leading-[18px] text-slate-600 dark:text-slate-400'>
          {row.published_at
            ? formatDateTime(row.published_at)
            : row.publish_at
              ? `Sends ${formatDateTime(row.publish_at)}`
              : 'Not sent'}
        </span>
      ),
    },
    {
      key: 'read',
      header: 'READ',
      hideBelow: 'xl',
      align: 'right',
      cell: (row) =>
        row.recipient_count ? (
          <span className='inline-flex items-center justify-end gap-2 tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
            <span>
              {row.read_count}/{row.recipient_count}
            </span>
            <PercentPill value={row.read_percent} />
          </span>
        ) : (
          <span className='text-sm text-slate-400'>—</span>
        ),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortKey: 'status',
      cell: (row) => (
        <StatusPill
          tone={toPillTone(ANNOUNCEMENT_STATUS[row.status].tone)}
          label={ANNOUNCEMENT_STATUS[row.status].label}
        />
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
          aria-label={`View ${row.title}`}
          title='View announcement'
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

  const filtered = Boolean(search.search || search.status || search.audience || search.priority)
  const newButton = canManage && (
    <Button size='sm' onClick={() => setEditing(null)}>
      <PlusIcon />
      New announcement
    </Button>
  )

  return (
    <Page>
      <PageHeader
        eyebrow='Communication'
        title='Announcements'
        description='Notices to parents, staff or chosen classes this academic year. See who has read each one.'
        actions={newButton}
      />

      <InsightCards items={cards} loading={insights.isPending} />

      <ListToolbar
        summary={list.data ? `${list.data.total} announcements` : ''}
        onClear={filtered ? () => navigate({ search: { page: 1 }, replace: true }) : undefined}
      >
        <SearchBox
          value={search.search ?? ''}
          onChange={(value) => setSearch({ search: value || undefined })}
          placeholder='Title or text'
          label='Search announcements'
        />
        <FilterSelect
          id='announcement-status-filter'
          label='Filter by status'
          allLabel='All statuses'
          value={search.status}
          options={(Object.keys(ANNOUNCEMENT_STATUS) as AnnouncementStatus[]).map((status) => ({
            value: status,
            label: ANNOUNCEMENT_STATUS[status].label,
          }))}
          onChange={(value) => setSearch({ status: value as AnnouncementsSearch['status'] })}
        />
        <FilterSelect
          id='announcement-audience-filter'
          label='Filter by audience'
          allLabel='Any audience'
          value={search.audience}
          options={(Object.keys(AUDIENCE_LABEL) as AnnouncementAudience[]).map((audience) => ({
            value: audience,
            label: AUDIENCE_LABEL[audience],
          }))}
          onChange={(value) => setSearch({ audience: value as AnnouncementsSearch['audience'] })}
        />
        <FilterSelect
          id='announcement-priority-filter'
          label='Filter by priority'
          allLabel='Any priority'
          value={search.priority}
          options={[
            { value: 'urgent', label: 'Urgent' },
            { value: 'normal', label: 'Normal' },
          ]}
          onChange={(value) => setSearch({ priority: value as AnnouncementsSearch['priority'] })}
        />
      </ListToolbar>

      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <h2 className='font-bold'>Announcements</h2>
            <SegmentedControl
              label='Filter by status'
              value={search.status ?? 'all'}
              onChange={(value) =>
                setSearch({
                  status: value === 'all' ? undefined : (value as AnnouncementStatus),
                  priority: undefined,
                })
              }
              options={[
                { value: 'all', label: 'All' },
                { value: 'published', label: 'Published' },
                { value: 'scheduled', label: 'Scheduled' },
                { value: 'draft', label: 'Draft' },
              ]}
            />
          </div>
          <span className='text-xs text-muted-foreground'>
            Click an announcement to view details and read count
          </span>
        </div>

        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          loading={list.isFetching}
          error={list.isError ? list.error.message : null}
          onRetry={() => list.refetch()}
          onRowClick={(row) => open(row.id)}
          sort={{ sort: search.sort ?? 'created_at', order: search.order ?? 'desc' }}
          onSortChange={(next) => setSearch(next as Partial<AnnouncementsSearch>)}
          empty={{
            icon: filtered ? AlertCircleIcon : MegaphoneIcon,
            title: filtered ? 'No announcements match these filters' : 'No announcements yet',
            description: filtered
              ? 'Try another word, or clear the filters.'
              : 'Write the first one for parents or staff.',
            action: filtered ? undefined : newButton || undefined,
          }}
          card={(row) => (
            <div className='table-typography grid gap-2'>
              <div className='flex items-start justify-between gap-2'>
                <span className='grid min-w-0 gap-1'>
                  <span className='flex flex-wrap items-center gap-1.5'>
                    {row.priority === 'urgent' && <StatusPill tone='danger' label='Urgent' />}
                    <span className='text-[13px] leading-[18px] font-semibold break-words text-slate-900 dark:text-slate-100'>
                      {row.title}
                    </span>
                  </span>
                  <span className='text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                    {row.audience_label}
                  </span>
                </span>
                <StatusPill
                  tone={toPillTone(ANNOUNCEMENT_STATUS[row.status].tone)}
                  label={ANNOUNCEMENT_STATUS[row.status].label}
                />
              </div>
              <span className='line-clamp-2 text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
                {row.body}
              </span>
              {row.recipient_count > 0 && (
                <span className='tabular text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                  Read by {row.read_count} of {row.recipient_count}
                </span>
              )}
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: list.data?.total ?? 0,
            label: 'announcements',
            onPageChange: (page) => navigate({ search: (prev) => ({ ...prev, page }) }),
          }}
        />
      </Card>

      <AnnouncementSheet
        announcementId={openId ?? null}
        canManage={canManage}
        onEdit={(row) => {
          open(undefined)
          setEditing(row)
        }}
        onClose={() => open(undefined)}
      />
      {editing !== undefined && (
        <AnnouncementForm
          announcement={editing}
          onOpenChange={(value) => !value && setEditing(undefined)}
        />
      )}
    </Page>
  )
}
