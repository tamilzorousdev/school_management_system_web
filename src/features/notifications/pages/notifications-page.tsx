import { useState, type ComponentType } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import {
  AlertCircleIcon,
  BellIcon,
  CloseXIcon,
  InboxIcon,
  MessageIcon,
  RefreshIcon,
  SearchIcon,
  SendIcon,
  SmartphoneIcon,
} from '@/components/common/icon'
import { DataTable, type Column } from '@/components/common/data-table'
import { FilterSelect } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { BulkActionBar } from '@/features/attendance/components/bulk-action-bar'
import { StatusPill, TableCheckbox } from '@/features/attendance/components/students-tab'
import { can, useMe } from '@/features/auth/api'
import { useNow } from '@/hooks/use-now'
import { alerts } from '@/lib/alerts'
import { formatDateTime, timeAgo } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  notificationKeys,
  useOutbox,
  useOutboxInsights,
  type Channel,
  type NotificationStatus,
  type OutboxItem,
} from '../api'
import { SendTestModal } from '../components/send-test-modal'
import type { OutboxSearch } from '../search'

const route = getRouteApi('/_app/notifications')
const LIMIT = 20

const CHANNELS: Record<Channel, { label: string; icon: ComponentType<{ className?: string }> }> = {
  in_app: { label: 'In-app', icon: InboxIcon },
  push: { label: 'Push', icon: SmartphoneIcon },
  sms: { label: 'SMS', icon: MessageIcon },
}

const STATUS: Record<
  NotificationStatus,
  { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' | 'info' }
> = {
  queued: { label: 'Queued', tone: 'info' },
  sent: { label: 'Sent', tone: 'success' },
  delivered: { label: 'Delivered', tone: 'success' },
  read: { label: 'Read', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  skipped: { label: 'Not sent', tone: 'warning' },
}

function ChannelLabel({ channel }: { channel: Channel }) {
  const Icon = CHANNELS[channel].icon
  return (
    <span className='inline-flex items-center gap-1.5 text-[14px] leading-5 font-normal text-slate-700 dark:text-slate-300'>
      <Icon className='size-4 text-slate-500 dark:text-slate-400' />
      {CHANNELS[channel].label}
    </span>
  )
}

function StatusBadge({ status }: { status: NotificationStatus }) {
  return <StatusPill tone={STATUS[status].tone} label={STATUS[status].label} />
}

export function NotificationsPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/notifications' })
  const routeNow = useNow(15_000)
  const [manualNow, setManualNow] = useState<number | null>(null)
  const now = Math.max(routeNow, manualNow ?? 0)
  const me = useMe().data
  const queryClient = useQueryClient()
  const [testOpen, setTestOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const outbox = useOutbox({ ...search, limit: LIMIT })
  const insights = useOutboxInsights()
  const rows = outbox.data?.items ?? []
  const isRefreshing = refreshing || outbox.isFetching || insights.isFetching

  const handleRefresh = async () => {
    setRefreshing(true)
    setManualNow(Date.now())
    try {
      await queryClient.invalidateQueries({ queryKey: notificationKeys.all })
      const [outboxRes, insightsRes] = await Promise.all([outbox.refetch(), insights.refetch()])
      if (outboxRes.isError) alerts.error(outboxRes.error.message)
      else if (insightsRes.isError) alerts.error(insightsRes.error.message)
    } finally {
      setRefreshing(false)
    }
  }

  const setSearch = (patch: Partial<OutboxSearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })

  const pick = (channel: Channel, status?: NotificationStatus) => {
    const active = search.channel === channel && search.status === status
    setSearch(active ? { channel: undefined, status: undefined } : { channel, status })
  }

  useShortcut('app.refresh', () => void handleRefresh())

  const pageIds = rows.map((row) => row.id)
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id))
  const isIndeterminate = !allSelected && pageIds.some((id) => selected.has(id))

  const toggle = (id: number) =>
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const toggleAll = () =>
    setSelected((current) => {
      const next = new Set(current)
      for (const id of pageIds) {
        if (allSelected) next.delete(id)
        else next.add(id)
      }
      return next
    })

  const data = insights.data
  const cards = [
    {
      key: 'all',
      label: 'Messages, last 24 hours',
      value: data?.last_24h ?? 0,
      hint: 'In-app, push and SMS together',
      icon: BellIcon,
      active: !search.channel && !search.status,
      onClick: () => setSearch({ channel: undefined, status: undefined }),
    },
    {
      key: 'push',
      label: 'Push delivered',
      value: data?.push.sent ?? 0,
      hint: `${(data?.push.skipped ?? 0) + (data?.push.failed ?? 0)} did not reach a phone`,
      icon: SmartphoneIcon,
      active: search.channel === 'push' && search.status === 'sent',
      onClick: () => pick('push', 'sent'),
    },
    {
      key: 'sms',
      label: 'SMS not sent',
      value: (data?.sms.skipped ?? 0) + (data?.sms.failed ?? 0),
      hint: `${data?.sms.sent ?? 0} SMS sent`,
      icon: MessageIcon,
      active: search.channel === 'sms' && search.status === 'skipped',
      onClick: () => pick('sms', 'skipped'),
    },
    {
      key: 'unread',
      label: 'Unread in the app',
      value: data?.unread_in_app ?? 0,
      hint: 'Waiting in notification centres',
      icon: InboxIcon,
      active: search.channel === 'in_app' && search.status === 'delivered',
      onClick: () => pick('in_app', 'delivered'),
    },
  ]

  const columns: Column<OutboxItem>[] = [
    {
      key: 'select',
      header: (
        <TableCheckbox
          ariaLabel='Select all notifications on this page'
          checked={allSelected}
          indeterminate={isIndeterminate}
          onChange={toggleAll}
        />
      ),
      className: 'h-10 w-12 text-center',
      cell: (item) => (
        <TableCheckbox
          ariaLabel={`Select ${item.title}`}
          checked={selected.has(item.id)}
          onChange={() => toggle(item.id)}
        />
      ),
    },
    {
      key: 'message',
      header: 'MESSAGE',
      className: 'h-10',
      cell: (item) => (
        <div className='grid min-h-[36px] max-w-md min-w-0 justify-center gap-0.5'>
          <span className='truncate text-[14px] leading-5 font-medium text-slate-900 dark:text-slate-100'>
            {item.title}
          </span>
          <span className='line-clamp-1 text-[12px] leading-4 text-slate-500 dark:text-slate-400'>
            {item.body}
          </span>
        </div>
      ),
    },
    {
      key: 'recipient',
      header: 'RECIPIENT',
      className: 'h-10',
      cell: (item) => (
        <div className='grid'>
          <span className='text-[14px] leading-5 font-normal text-slate-800 dark:text-slate-200'>
            {item.user?.name ?? 'Unknown'}
          </span>
          <span className='tabular text-[12px] leading-4 text-slate-500 dark:text-slate-400'>
            {item.recipient ?? item.user?.mobile}
          </span>
        </div>
      ),
    },
    {
      key: 'channel',
      header: 'CHANNEL',
      sortKey: 'channel',
      className: 'h-10',
      cell: (item) => <ChannelLabel channel={item.channel} />,
    },
    {
      key: 'status',
      header: 'STATUS',
      sortKey: 'status',
      className: 'h-10',
      cell: (item) => (
        <div className='grid justify-items-start gap-1'>
          <StatusBadge status={item.status} />
          {item.error && (
            <span
              className='max-w-56 truncate text-[11px] text-slate-500 dark:text-slate-400'
              title={item.error}
            >
              {item.error}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'template',
      header: 'TEMPLATE',
      hideBelow: 'xl',
      className: 'h-10',
      cell: (item) => (
        <span className='font-mono text-xs text-slate-500 dark:text-slate-400'>
          {item.template_code ?? '—'}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'CREATED',
      sortKey: 'created_at',
      hideBelow: 'lg',
      className: 'h-10',
      cell: (item) => (
        <span
          className='text-[14px] leading-5 font-normal text-slate-500 dark:text-slate-400'
          title={formatDateTime(item.created_at)}
        >
          {timeAgo(item.created_at, now)}
        </span>
      ),
    },
  ]

  const filtered = Boolean(search.search || search.channel || search.status)

  return (
    <Page>
      <PageHeader
        eyebrow='Communication'
        title='Notifications'
        description='Every message the school sends, on every channel, with its delivery status. SMS that are waiting for DLT approval show here as not sent.'
        actions={
          <div className='flex items-center gap-2'>
            <Button
              variant='secondary'
              size='md'
              loading={isRefreshing}
              loadingText='Refreshing'
              onClick={() => void handleRefresh()}
            >
              <RefreshIcon className='size-4' />
              Refresh
            </Button>
            {can(me, 'notifications.send') && (
              <Button variant='primary' size='md' onClick={() => setTestOpen(true)}>
                <SendIcon className='size-4' />
                Send test
              </Button>
            )}
          </div>
        }
      />

      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {insights.isPending
          ? Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className='h-[118px] rounded-lg' />
            ))
          : cards.map((card) => {
              const Icon = card.icon
              return (
                <button
                  key={card.key}
                  type='button'
                  onClick={card.onClick}
                  className={cn(
                    'flex min-h-[118px] flex-col justify-between gap-2 rounded-lg border bg-white p-4 text-left transition-all outline-none dark:bg-slate-900',
                    insights.isFetching && !insights.isPending && 'opacity-70',
                    card.active
                      ? 'border-[#127D48] bg-[#EAF7F0]/40 ring-1 ring-[#127D48]/30 dark:border-emerald-500 dark:bg-emerald-950/30'
                      : 'border-[#DFE4E1] hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                  )}
                >
                  <div className='flex w-full items-center justify-between gap-2'>
                    <span className='text-[13px] font-medium text-slate-600 dark:text-slate-400'>
                      {card.label}
                    </span>
                    <Icon className='size-4 shrink-0 text-slate-400 dark:text-slate-500' />
                  </div>
                  <div className='tabular text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100'>
                    {card.value}
                  </div>
                  <span className='text-xs font-medium text-[#127D48] dark:text-emerald-400'>
                    {card.hint}
                  </span>
                </button>
              )
            })}
      </div>

      <Card className='overflow-hidden rounded-lg border-[#DFE4E1] bg-white dark:border-slate-800 dark:bg-slate-900'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF0EE] px-4 py-3 dark:border-slate-800'>
          <div className='flex flex-wrap items-center gap-2'>
            <div className='flex h-8 w-full items-center gap-2 rounded-md border border-[#DFE4E1] bg-white px-3 sm:w-[280px] dark:border-slate-700 dark:bg-slate-950'>
              <SearchIcon className='size-3.5 shrink-0 text-slate-400' />
              <input
                type='search'
                value={search.search ?? ''}
                onChange={(event) => setSearch({ search: event.target.value || undefined })}
                placeholder='Search in notifications…'
                aria-label='Search notifications'
                className='min-w-0 flex-1 bg-transparent text-[13px] leading-5 text-[#171B19] outline-none placeholder:text-slate-400 dark:text-slate-100'
              />
            </div>
            <FilterSelect
              id='channel-filter'
              label='Filter by channel'
              allLabel='All channels'
              value={search.channel}
              options={Object.entries(CHANNELS).map(([value, item]) => ({
                value,
                label: item.label,
              }))}
              onChange={(channel) => setSearch({ channel: channel as Channel | undefined })}
            />
            <FilterSelect
              id='status-filter'
              label='Filter by status'
              allLabel='All statuses'
              value={search.status}
              options={Object.entries(STATUS).map(([value, item]) => ({ value, label: item.label }))}
              onChange={(status) => setSearch({ status: status as NotificationStatus | undefined })}
            />
            {search.channel && (
              <button
                type='button'
                onClick={() => setSearch({ channel: undefined })}
                className='inline-flex h-7 items-center gap-1 rounded-md border border-[#A7F3D0] bg-[#EAF7F0] px-2 text-xs font-medium text-[#127D48] hover:bg-[#D5EFE1] dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              >
                <span>Channel: {CHANNELS[search.channel].label}</span>
                <CloseXIcon className='size-3' />
              </button>
            )}
            {search.status && (
              <button
                type='button'
                onClick={() => setSearch({ status: undefined })}
                className='inline-flex h-7 items-center gap-1 rounded-md border border-[#A7F3D0] bg-[#EAF7F0] px-2 text-xs font-medium text-[#127D48] hover:bg-[#D5EFE1] dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              >
                <span>Status: {STATUS[search.status].label}</span>
                <CloseXIcon className='size-3' />
              </button>
            )}
            {filtered && (
              <Button
                variant='ghost'
                size='sm'
                onClick={() => navigate({ search: { page: 1 }, replace: true })}
                className='h-8 text-xs font-medium text-[#127D48] hover:bg-[#EAF7F0] dark:text-emerald-400'
              >
                Clear all
              </Button>
            )}
          </div>
          <span className='text-xs text-slate-500 dark:text-slate-400'>
            {outbox.data ? `${outbox.data.total} messages` : ''}
          </span>
        </div>

        {selected.size > 0 && (
          <BulkActionBar
            count={selected.size}
            label='selected'
            onClear={() => setSelected(new Set())}
            actions={[
              {
                label: 'Refresh',
                icon: <RefreshIcon className={cn('size-3.5', isRefreshing && 'animate-spin')} />,
                onClick: () => void handleRefresh(),
              },
            ]}
          />
        )}

        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(item) => item.id}
          loading={outbox.isFetching}
          error={outbox.isError ? outbox.error.message : null}
          onRetry={() => void handleRefresh()}
          isSelected={(item) => selected.has(item.id)}
          rowClassName={(item) =>
            cn(
              'h-[52px] border-b border-[#EDF0EE] text-[14px] leading-5 font-normal text-[#171B19] hover:bg-[#F5F7F6] dark:border-slate-800 dark:text-slate-100 dark:hover:bg-slate-900/50',
              selected.has(item.id) &&
                'bg-[#EAF7F0] hover:bg-[#EAF7F0] dark:bg-emerald-950/40 dark:hover:bg-emerald-950/50'
            )
          }
          sort={{ sort: search.sort, order: search.order ?? 'desc' }}
          onSortChange={(next) => setSearch(next as Partial<OutboxSearch>)}
          empty={{
            icon: filtered ? AlertCircleIcon : BellIcon,
            title: filtered ? 'No messages match these filters' : 'Nothing sent yet',
            description: filtered
              ? 'Try another search or clear the filters.'
              : 'Send a test notification to see the delivery pipeline at work.',
          }}
          card={(item) => (
            <div className='table-typography grid gap-2'>
              <div className='flex items-start justify-between gap-3'>
                <div className='flex items-start gap-2.5'>
                  <TableCheckbox
                    ariaLabel={`Select ${item.title}`}
                    checked={selected.has(item.id)}
                    onChange={() => toggle(item.id)}
                  />
                  <span className='text-[14px] leading-5 font-medium text-slate-900 dark:text-slate-100'>
                    {item.title}
                  </span>
                </div>
                <StatusBadge status={item.status} />
              </div>
              <p className='line-clamp-2 text-[13px] leading-5 text-slate-500 dark:text-slate-400'>
                {item.body}
              </p>
              <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400'>
                <ChannelLabel channel={item.channel} />
                <span>{item.user?.name}</span>
                <span>{timeAgo(item.created_at, now)}</span>
              </div>
              {item.error && <p className='text-xs text-slate-500'>{item.error}</p>}
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: outbox.data?.total ?? 0,
            label: 'messages',
            onPageChange: (page) => navigate({ search: (prev) => ({ ...prev, page }) }),
          }}
        />
      </Card>

      <SendTestModal open={testOpen} onOpenChange={setTestOpen} />
    </Page>
  )
}
