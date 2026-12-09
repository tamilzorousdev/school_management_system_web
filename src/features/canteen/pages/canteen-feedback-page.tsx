import { useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import {
  CircleOff,
  Hourglass,
  MessageSquareHeart,
  MessageSquareWarning,
  Plus,
  ShieldAlert,
  Star,
} from 'lucide-react'
import { DataTable, type Column } from '@/components/common/data-table'
import { DatePicker } from '@/components/common/date-picker'
import { EmptyState } from '@/components/common/display'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { can, useMe } from '@/features/auth/api'
import { formatDateTime } from '@/lib/format'
import { useFeedbackInsights, useFeedbackList, type Feedback } from '../api-people'
import { FeedbackDetailSheet } from '../components/feedback-detail-sheet'
import { FeedbackFormModal } from '../components/feedback-form-modal'
import { FeedbackRatingPanel } from '../components/feedback-rating-panel'
import { RatingStars } from '../components/feedback-rating'
import {
  FEEDBACK_CATEGORY,
  FEEDBACK_KIND,
  FEEDBACK_STATUS,
  labelOptions,
  toneOptions,
} from '../labels-people'
import type { CanteenFeedbackSearch } from '../search-feedback'

const route = getRouteApi('/_app/canteen/feedback')

const LIMIT = 20

const countOf = (items: { key: string; count: number }[] | undefined, key: string) =>
  items?.find((item) => item.key === key)?.count ?? 0

export function CanteenFeedbackPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/canteen/feedback' })
  const me = useMe().data
  const allowed = can(me, 'canteen.view')
  const canManage = can(me, 'canteen.manage')
  const canLog = can(me, 'canteen.order')
  const [formOpen, setFormOpen] = useState(false)

  const list = useFeedbackList({
    page: search.page,
    limit: LIMIT,
    search: search.search,
    kind: search.kind,
    category: search.category,
    status: search.status,
    rating: search.rating,
    from: search.from,
    to: search.to,
    sort: search.sort,
    order: search.order,
  })
  const insights = useFeedbackInsights()
  const data = insights.data
  const rows = list.data?.items ?? []

  const setSearch = (patch: Partial<CanteenFeedbackSearch>) =>
    void navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })

  useShortcut(
    'app.refresh',
    () => {
      void list.refetch()
      void insights.refetch()
    },
    { enabled: allowed }
  )

  if (me && !allowed) {
    return (
      <Page>
        <PageHeader eyebrow='Canteen' title='Feedback and complaints' />
        <EmptyState
          icon={ShieldAlert}
          title='No access to the canteen'
          description='Ask the school admin for the canteen permission.'
        />
      </Page>
    )
  }

  const toggle = (patch: Partial<CanteenFeedbackSearch>, active: boolean) =>
    setSearch(
      active
        ? Object.fromEntries(Object.keys(patch).map((key) => [key, undefined]))
        : { kind: undefined, status: undefined, ...patch }
    )

  const open = countOf(data?.by_status, 'open') + countOf(data?.by_status, 'in_progress')

  const cards: Insight[] = [
    {
      key: 'total',
      label: 'All entries',
      value: data?.total ?? 0,
      hint: `${countOf(data?.by_kind, 'feedback')} feedback · ${countOf(data?.by_kind, 'complaint')} complaints`,
      icon: MessageSquareHeart,
      tone: 'primary',
      active: !search.kind && !search.status && !search.rating,
      onClick: () => setSearch({ kind: undefined, status: undefined, rating: undefined }),
    },
    {
      key: 'open',
      label: 'Open',
      value: countOf(data?.by_status, 'open'),
      hint: `${open - countOf(data?.by_status, 'open')} in progress`,
      icon: Hourglass,
      tone: 'danger',
      active: search.status === 'open',
      onClick: () => toggle({ status: 'open' }, search.status === 'open'),
    },
    {
      key: 'complaints',
      label: 'Complaints',
      value: countOf(data?.by_kind, 'complaint'),
      hint: 'Tap to list complaints only',
      icon: MessageSquareWarning,
      tone: 'warning',
      active: search.kind === 'complaint',
      onClick: () => toggle({ kind: 'complaint' }, search.kind === 'complaint'),
    },
    {
      key: 'rating',
      label: 'Average rating',
      value: data?.average_rating ? `${data.average_rating} / 5` : '—',
      hint: 'From feedback with a rating',
      icon: Star,
      tone: 'success',
    },
  ]

  const statusBadge = (row: Feedback) => (
    <Badge tone={FEEDBACK_STATUS[row.status].tone} dot>
      {FEEDBACK_STATUS[row.status].label}
    </Badge>
  )

  const columns: Column<Feedback>[] = [
    {
      key: 'subject',
      header: 'SUBJECT',
      cell: (row) => (
        <div className='grid min-w-0'>
          <span className='truncate text-sm font-semibold'>{row.subject}</span>
          <span className='truncate text-xs text-muted-foreground'>{row.message}</span>
        </div>
      ),
    },
    {
      key: 'kind',
      header: 'KIND',
      cell: (row) => (
        <Badge tone={FEEDBACK_KIND[row.kind].tone}>{FEEDBACK_KIND[row.kind].label}</Badge>
      ),
    },
    {
      key: 'category',
      header: 'CATEGORY',
      sortKey: 'category',
      hideBelow: 'lg',
      cell: (row) => FEEDBACK_CATEGORY[row.category],
    },
    {
      key: 'rating',
      header: 'RATING',
      sortKey: 'rating',
      cell: (row) => <RatingStars value={row.rating} />,
    },
    { key: 'status', header: 'STATUS', sortKey: 'status', cell: statusBadge },
    {
      key: 'created_at',
      header: 'LOGGED',
      sortKey: 'created_at',
      hideBelow: 'lg',
      cell: (row) => (
        <span className='text-xs text-muted-foreground'>{formatDateTime(row.created_at)}</span>
      ),
    },
  ]

  const filtered = Boolean(
    search.search ||
    search.kind ||
    search.category ||
    search.status ||
    search.rating ||
    search.from ||
    search.to
  )

  const addButton = canLog && (
    <Button onClick={() => setFormOpen(true)}>
      <Plus />
      Log feedback
    </Button>
  )

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Feedback and complaints'
        description='Ratings and complaints about food, hygiene, service and price. Resolve a complaint with a note of what was done.'
        actions={addButton}
      />

      <InsightCards items={cards} loading={insights.isPending} />
      <FeedbackRatingPanel
        data={data}
        rating={search.rating}
        onRating={(rating) => setSearch({ rating })}
      />

      <Card className='overflow-hidden'>
        <ListToolbar
          summary={
            list.data ? `${list.data.total} ${list.data.total === 1 ? 'entry' : 'entries'}` : ''
          }
          onClear={
            filtered ? () => void navigate({ search: { page: 1 }, replace: true }) : undefined
          }
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => setSearch({ search: value || undefined })}
            placeholder='Search subject or message'
            label='Search feedback'
          />
          <FilterSelect
            id='canteen-feedback-kind'
            label='Filter by kind'
            allLabel='All kinds'
            value={search.kind}
            options={toneOptions(FEEDBACK_KIND)}
            onChange={(kind) => setSearch({ kind: kind as CanteenFeedbackSearch['kind'] })}
          />
          <FilterSelect
            id='canteen-feedback-category'
            label='Filter by category'
            allLabel='All categories'
            value={search.category}
            options={labelOptions(FEEDBACK_CATEGORY)}
            onChange={(category) =>
              setSearch({ category: category as CanteenFeedbackSearch['category'] })
            }
          />
          <FilterSelect
            id='canteen-feedback-status'
            label='Filter by status'
            allLabel='All statuses'
            value={search.status}
            options={toneOptions(FEEDBACK_STATUS)}
            onChange={(status) => setSearch({ status: status as CanteenFeedbackSearch['status'] })}
          />
          <FilterSelect
            id='canteen-feedback-rating'
            label='Filter by rating'
            allLabel='Any rating'
            value={search.rating ? String(search.rating) : undefined}
            options={[5, 4, 3, 2, 1].map((value) => ({
              value: String(value),
              label: `${value} ${value === 1 ? 'star' : 'stars'}`,
            }))}
            onChange={(rating) => setSearch({ rating: rating ? Number(rating) : undefined })}
          />
          <label className='flex w-full items-center gap-2 text-xs text-muted-foreground sm:w-auto'>
            <span className='w-10 shrink-0 sm:w-auto'>From</span>
            <DatePicker
              id='canteen-feedback-from'
              value={search.from ?? ''}
              max={search.to}
              clearable={Boolean(search.from)}
              className='h-9 sm:w-40'
              onChange={(value: string) => setSearch({ from: value || undefined })}
            />
          </label>
          <label className='flex w-full items-center gap-2 text-xs text-muted-foreground sm:w-auto'>
            <span className='w-10 shrink-0 sm:w-auto'>To</span>
            <DatePicker
              id='canteen-feedback-to'
              value={search.to ?? ''}
              min={search.from}
              align='end'
              clearable={Boolean(search.to)}
              className='h-9 sm:w-40'
              onChange={(value: string) => setSearch({ to: value || undefined })}
            />
          </label>
        </ListToolbar>

        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          loading={list.isFetching}
          error={list.isError ? list.error.message : null}
          onRetry={() => void list.refetch()}
          onRowClick={(row) => setSearch({ open: row.id, page: search.page })}
          sort={{ sort: search.sort, order: search.order ?? 'desc' }}
          onSortChange={(next) => setSearch(next as Partial<CanteenFeedbackSearch>)}
          empty={{
            icon: filtered ? CircleOff : MessageSquareHeart,
            title: filtered ? 'Nothing matches these filters' : 'No feedback yet',
            description: filtered
              ? 'Try another word or clear the filters.'
              : 'Log what diners say so the team can act on it.',
            action: !filtered ? addButton || undefined : undefined,
          }}
          card={(row) => (
            <div className='grid gap-2 p-3'>
              <div className='flex items-start justify-between gap-2'>
                <span className='min-w-0 text-sm font-semibold'>{row.subject}</span>
                {statusBadge(row)}
              </div>
              <p className='line-clamp-2 text-xs text-muted-foreground'>{row.message}</p>
              <div className='flex flex-wrap items-center gap-2'>
                <Badge tone={FEEDBACK_KIND[row.kind].tone}>{FEEDBACK_KIND[row.kind].label}</Badge>
                <span className='text-xs text-muted-foreground'>
                  {FEEDBACK_CATEGORY[row.category]}
                </span>
                <RatingStars value={row.rating} />
              </div>
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: list.data?.total ?? 0,
            label: 'entries',
            onPageChange: (page) => void navigate({ search: (prev) => ({ ...prev, page }) }),
          }}
        />
      </Card>

      {formOpen && (
        <FeedbackFormModal
          onClose={() => setFormOpen(false)}
          onCreated={(feedback) => setSearch({ open: feedback.id })}
        />
      )}
      <FeedbackDetailSheet
        feedbackId={search.open}
        canManage={canManage}
        onClose={() =>
          void navigate({ search: (prev) => ({ ...prev, open: undefined }), replace: true })
        }
      />
    </Page>
  )
}
