import { useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { CheckCheck } from 'lucide-react'
import {
  BellIcon,
  EyeIcon,
  ListIcon,
  LoaderIcon,
  MegaphoneIcon,
  PlusIcon,
  UsersIcon,
} from '@/components/common/icon'
import { DataTable, type Column } from '@/components/common/data-table'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import type { BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { StatusPill } from '@/features/attendance/components/students-tab'
import { can, useMe } from '@/features/auth/api'
import { formatDate, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  useEmergencyInsights,
  useEmergencyList,
  type BroadcastState,
  type EmergencyBroadcast,
  type EmergencyCategory,
} from '../api'
import { BroadcastSheet } from '../components/broadcast-sheet'
import { ComposeModal, type ComposePrefill } from '../components/compose-modal'
import { ReadyMessagesModal } from '../components/ready-messages-modal'
import {
  BROADCAST_STATE,
  BROADCAST_STATUS,
  CATEGORY_LABEL,
  SEVERITY,
  STATE_OPTIONS,
} from '../labels'
import type { EmergencySearch } from '../search'

const route = getRouteApi('/_app/emergency')
const LIMIT = 20

const pct = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : `${value}%`

type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info'
const toPillTone = (tone: BadgeTone): PillTone =>
  tone === 'success' || tone === 'warning' || tone === 'danger' || tone === 'info'
    ? tone
    : 'neutral'

function PercentPill({ value, good, fair }: { value: number | null | undefined; good: number; fair: number }) {
  const pillClass =
    value === null || value === undefined
      ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
      : value >= good
        ? 'bg-[#ECFDF5] text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-300'
        : value >= fair
          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold tracking-tight tabular-nums',
        pillClass
      )}
    >
      {pct(value)}
    </span>
  )
}

export function EmergencyPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/emergency' })
  const me = useMe().data
  const canSend = can(me, 'emergency.send')
  const canApprove = can(me, 'emergency.approve')
  const setSearch = (patch: Partial<EmergencySearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })
  const list = useEmergencyList({
    page: search.page,
    limit: LIMIT,
    search: search.search,
    category: search.category,
    state: search.state,
  })
  const insights = useEmergencyInsights()
  const [composing, setComposing] = useState<ComposePrefill | null>(null)
  const [managing, setManaging] = useState(false)

  useShortcut('app.refresh', () => void list.refetch())

  const last = insights.data?.last
  const cards: Insight[] = [
    {
      key: 'month',
      label: 'Broadcasts this month',
      value: insights.data?.this_month ?? 0,
      hint: `${insights.data?.recipients ?? 0} people`,
      icon: MegaphoneIcon,
      tone: 'danger',
    },
    {
      key: 'reached',
      label: 'Reached by push or SMS',
      value: pct(insights.data?.reached_percent),
      hint: 'This month',
      icon: BellIcon,
      tone: 'primary',
    },
    {
      key: 'ack',
      label: 'Acknowledged',
      value: pct(insights.data?.acknowledged_percent),
      hint: 'Pressed “I have seen this”',
      icon: CheckCheck,
      tone: 'success',
    },
    {
      key: 'last',
      label: insights.data?.sending ? 'Sending now' : 'Last broadcast',
      value: insights.data?.sending ? insights.data.sending : last ? formatDate(last.sent_at) : '—',
      hint: last ? last.title : 'None yet',
      icon: insights.data?.sending ? LoaderIcon : UsersIcon,
      tone: insights.data?.sending ? 'warning' : 'neutral',
      onClick: last ? () => setSearch({ id: last.id }) : undefined,
    },
  ]

  const columns: Column<EmergencyBroadcast>[] = [
    {
      key: 'title',
      header: 'MESSAGE ⇅',
      cell: (row) => (
        <span className='grid min-w-0 gap-1'>
          <span className='truncate text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
            {row.title}
          </span>
          <span className='flex flex-wrap items-center gap-1.5 text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
            <StatusPill
              tone={toPillTone(SEVERITY[row.severity].tone)}
              label={SEVERITY[row.severity].label}
            />
            <span>
              {CATEGORY_LABEL[row.category]} · {row.audience_label}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: 'sent',
      header: 'SENT',
      hideBelow: 'lg',
      cell: (row) => (
        <span className='grid'>
          <span className='text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
            {formatDateTime(row.sent_at)}
          </span>
          <span className='text-[11.5px] leading-[16px] text-slate-400 dark:text-slate-500'>
            {row.sent_by?.name ?? ''}
          </span>
        </span>
      ),
    },
    {
      key: 'people',
      header: 'PEOPLE',
      cell: (row) => (
        <span className='tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
          {row.counts.total}
        </span>
      ),
    },
    {
      key: 'reached',
      header: 'REACHED',
      cell: (row) => <PercentPill value={row.counts.reached_percent} good={85} fair={60} />,
    },
    {
      key: 'ack',
      header: 'ACKNOWLEDGED',
      cell: (row) => <PercentPill value={row.counts.acknowledged_percent} good={75} fair={50} />,
    },
    {
      key: 'status',
      header: 'STATUS',
      cell: (row) => <StateBadges row={row} />,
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
          title='View broadcast'
          className='text-slate-500 hover:bg-[#EAF7F0] hover:text-[#127D48] dark:text-slate-400 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400'
          onClick={(event) => {
            event.stopPropagation()
            setSearch({ id: row.id })
          }}
        >
          <EyeIcon className='size-4' />
        </Button>
      ),
    },
  ]

  const filtered = Boolean(search.search || search.category || search.state)
  return (
    <Page>
      <PageHeader
        eyebrow='Communication'
        title='Emergency broadcast'
        description='Send an urgent message to all parents, staff or chosen classes at once, by app, push and SMS, and see who has read and acknowledged it.'
        actions={
          canSend ? (
            <>
              <Button variant='outline' size='sm' onClick={() => setManaging(true)}>
                <ListIcon />
                Ready messages
              </Button>
              <Button variant='destructive' size='sm' onClick={() => setComposing({})}>
                <PlusIcon />
                New emergency broadcast
              </Button>
            </>
          ) : undefined
        }
      />
      <InsightCards items={cards} loading={insights.isPending} />
      <ListToolbar
        summary={list.data ? `${list.data.total} broadcasts` : ''}
        onClear={
          filtered
            ? () => setSearch({ search: undefined, category: undefined, state: undefined })
            : undefined
        }
      >
        <SearchBox
          value={search.search ?? ''}
          onChange={(value) => setSearch({ search: value || undefined })}
          placeholder='Title or message'
          label='Search broadcasts'
        />
        <FilterSelect
          id='emergency-category'
          label='Type'
          allLabel='All types'
          value={search.category}
          options={Object.entries(CATEGORY_LABEL).map(([value, label]) => ({ value, label }))}
          onChange={(value) => setSearch({ category: value as EmergencyCategory | undefined })}
        />
        <FilterSelect
          id='emergency-status'
          label='Status'
          allLabel='All statuses'
          value={search.state}
          options={STATE_OPTIONS}
          onChange={(value) => setSearch({ state: value as BroadcastState | undefined })}
        />
      </ListToolbar>
      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
          <h2 className='font-bold'>Broadcasts</h2>
          <span className='text-xs text-muted-foreground'>
            Click a broadcast to view delivery & acknowledgements
          </span>
        </div>
        <DataTable
          rows={list.data?.items ?? []}
          columns={columns}
          rowKey={(row) => row.id}
          loading={list.isPending}
          error={list.error?.message}
          onRetry={() => void list.refetch()}
          onRowClick={(row) => setSearch({ id: row.id })}
          empty={{
            icon: MegaphoneIcon,
            title: filtered ? 'No broadcasts match' : 'No emergency broadcasts yet',
            description: filtered
              ? 'Clear the filters to see all broadcasts.'
              : 'Use New emergency broadcast when something urgent needs every parent to know at once.',
          }}
          card={(row) => (
            <div className='table-typography grid gap-2'>
              <div className='flex items-start justify-between gap-2'>
                <span className='text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
                  {row.title}
                </span>
                <StateBadges row={row} />
              </div>
              <span className='text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                {formatDateTime(row.sent_at)} · {row.counts.total} people · reached{' '}
                {pct(row.counts.reached_percent)} · acknowledged{' '}
                {pct(row.counts.acknowledged_percent)}
              </span>
            </div>
          )}
          pagination={
            list.data
              ? {
                  page: search.page,
                  limit: list.data.limit,
                  total: list.data.total,
                  label: 'broadcasts',
                  onPageChange: (page) =>
                    navigate({ search: (prev) => ({ ...prev, page }), replace: true }),
                }
              : undefined
          }
        />
      </Card>
      <BroadcastSheet
        broadcastId={search.id}
        canSend={canSend}
        canApprove={canApprove}
        onClose={() => setSearch({ id: undefined })}
        onAllClear={(broadcast) => setComposing({ follow_up_of: broadcast })}
      />
      {composing && (
        <ComposeModal
          prefill={composing}
          onClose={() => setComposing(null)}
          onSent={(broadcast) => {
            setComposing(null)
            setSearch({ id: broadcast.id })
          }}
        />
      )}
      <ReadyMessagesModal open={managing} onOpenChange={setManaging} />
    </Page>
  )
}

function StateBadges({ row }: { row: EmergencyBroadcast }) {
  const delivery = row.status === 'sending' || row.status === 'partly_failed'
  return (
    <span className='flex flex-wrap gap-1'>
      <StatusPill
        tone={toPillTone(BROADCAST_STATE[row.state].tone)}
        label={BROADCAST_STATE[row.state].label}
      />
      {delivery && (
        <StatusPill
          tone={toPillTone(BROADCAST_STATUS[row.status].tone)}
          label={BROADCAST_STATUS[row.status].label}
        />
      )}
    </span>
  )
}
