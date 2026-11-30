import { useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { FileStack, Radio, TrendingUp } from 'lucide-react'
import {
  ClipboardEditIcon,
  EditIcon,
  EyeIcon,
  MessageIcon,
  PlusIcon,
} from '@/components/common/icon'
import { DataTable, type Column } from '@/components/common/data-table'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { PageTabs } from '@/components/common/page-tabs'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import type { BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { StatusPill } from '@/features/attendance/components/students-tab'
import { can, useMe } from '@/features/auth/api'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSurveyInsights, useSurveys, type Survey, type SurveyStatus } from '../api'
import { TemplatesModal } from '../components/templates-modal'
import { pct, STATUS, STATUS_TABS } from '../labels'
import type { SurveysSearch } from '../search'

const route = getRouteApi('/_app/surveys')
const LIMIT = 20

type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info'
const toPillTone = (tone: BadgeTone): PillTone =>
  tone === 'success' || tone === 'warning' || tone === 'danger' || tone === 'info'
    ? tone
    : 'neutral'

function PercentPill({ value }: { value: number | null | undefined }) {
  const pillClass =
    value === null || value === undefined
      ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
      : value >= 75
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
      {pct(value)}
    </span>
  )
}

const EMPTY: Record<SurveyStatus, { title: string; description: string }> = {
  open: {
    title: 'No open forms',
    description: 'Forms you send show here while people can still answer.',
  },
  scheduled: {
    title: 'Nothing scheduled',
    description: 'Choose Send later when you send a form to schedule it.',
  },
  draft: {
    title: 'No drafts',
    description: 'Start a new form; it stays a draft until you send it.',
  },
  closed: { title: 'No closed forms', description: 'Forms move here after their close date.' },
}

export function SurveysPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/surveys' })
  const canManage = can(useMe().data, 'surveys.manage')
  const [managing, setManaging] = useState(false)
  const setSearch = (patch: Partial<SurveysSearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })
  const list = useSurveys({
    page: search.page,
    limit: LIMIT,
    search: search.search,
    status: search.status,
  })
  const insights = useSurveyInsights()

  useShortcut('app.refresh', () => void list.refetch())

  const open = (survey: Survey) =>
    survey.status === 'draft'
      ? void navigate({ to: '/surveys/$surveyId/edit', params: { surveyId: String(survey.id) } })
      : void navigate({
          to: '/surveys/$surveyId',
          params: { surveyId: String(survey.id) },
          search: { tab: 'results', page: 1 },
        })

  const cards: Insight[] = [
    {
      key: 'open',
      label: 'Open now',
      value: insights.data?.open ?? 0,
      hint: 'Taking answers',
      icon: Radio,
      tone: 'success',
      active: search.status === 'open',
      onClick: () => setSearch({ status: 'open' }),
    },
    {
      key: 'drafts',
      label: 'Drafts',
      value: insights.data?.drafts ?? 0,
      hint: 'Not sent yet',
      icon: EditIcon,
      tone: 'neutral',
      active: search.status === 'draft',
      onClick: () => setSearch({ status: 'draft' }),
    },
    {
      key: 'answers',
      label: 'Answers this month',
      value: insights.data?.answers_this_month ?? 0,
      hint: 'From the apps',
      icon: MessageIcon,
      tone: 'primary',
    },
    {
      key: 'rate',
      label: 'Average response rate',
      value: pct(insights.data?.average_response_rate),
      hint: 'Sent forms this year',
      icon: TrendingUp,
      tone: 'info',
    },
  ]

  const columns: Column<Survey>[] = [
    {
      key: 'title',
      header: 'FORM ⇅',
      cell: (row) => (
        <span className='grid min-w-0'>
          <span className='truncate text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
            {row.title}
          </span>
          <span className='truncate text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
            {row.questions.length} {row.questions.length === 1 ? 'question' : 'questions'}
            {row.is_anonymous ? ' · anonymous' : ''}
            {row.per_child ? ' · per child' : ''}
          </span>
        </span>
      ),
    },
    {
      key: 'audience',
      header: 'SENT TO',
      hideBelow: 'lg',
      cell: (row) => (
        <span className='text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
          {row.audience_label}
        </span>
      ),
    },
    {
      key: 'answered',
      header: 'ANSWERED',
      cell: (row) =>
        row.status === 'draft' ? (
          <span className='text-slate-400'>—</span>
        ) : (
          <span className='flex items-center gap-2 tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
            <span>
              {row.counts.answered} / {row.counts.recipients}
            </span>
            <PercentPill value={row.counts.response_rate} />
          </span>
        ),
    },
    {
      key: 'closes',
      header: 'CLOSES',
      hideBelow: 'lg',
      cell: (row) => (
        <span className='text-[13px] leading-[18px] text-slate-500 dark:text-slate-400'>
          {formatDateTime(row.closes_at)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      cell: (row) => (
        <StatusPill tone={toPillTone(STATUS[row.status].tone)} label={STATUS[row.status].label} />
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
          aria-label={row.status === 'draft' ? `Edit ${row.title}` : `View ${row.title}`}
          title={row.status === 'draft' ? 'Edit draft' : 'View results'}
          className='text-slate-500 hover:bg-[#EAF7F0] hover:text-[#127D48] dark:text-slate-400 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400'
          onClick={(event) => {
            event.stopPropagation()
            open(row)
          }}
        >
          {row.status === 'draft' ? (
            <EditIcon className='size-4' />
          ) : (
            <EyeIcon className='size-4' />
          )}
        </Button>
      ),
    },
  ]

  const empty = EMPTY[search.status]
  return (
    <Page>
      <PageHeader
        eyebrow='Communication'
        title='Surveys & forms'
        description='Build a form with your own questions, send it to parents or staff, and see the answers as they come in from the apps.'
        actions={
          canManage ? (
            <>
              <Button variant='outline' size='sm' onClick={() => setManaging(true)}>
                <FileStack />
                Ready-made forms
              </Button>
              <Button size='sm' onClick={() => void navigate({ to: '/surveys/new' })}>
                <PlusIcon />
                New form
              </Button>
            </>
          ) : undefined
        }
      />
      <PageTabs
        label='Form status'
        value={search.status}
        onChange={(status) => setSearch({ status })}
        tabs={STATUS_TABS}
      />
      <InsightCards items={cards} loading={insights.isPending} />
      <ListToolbar
        summary={list.data ? `${list.data.total} forms` : ''}
        onClear={search.search ? () => setSearch({ search: undefined }) : undefined}
      >
        <SearchBox
          value={search.search ?? ''}
          onChange={(value) => setSearch({ search: value || undefined })}
          placeholder='Title or description'
          label='Search forms'
        />
      </ListToolbar>
      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
          <h2 className='font-bold'>Forms</h2>
          <span className='text-xs text-muted-foreground'>
            {search.status === 'draft'
              ? 'Click a draft to continue editing'
              : 'Click a form to view responses and results'}
          </span>
        </div>
        <DataTable
          rows={list.data?.items ?? []}
          columns={columns}
          rowKey={(row) => row.id}
          loading={list.isPending}
          error={list.error?.message}
          onRetry={() => void list.refetch()}
          onRowClick={open}
          empty={{
            icon: ClipboardEditIcon,
            title: search.search ? 'No forms match' : empty.title,
            description: search.search
              ? 'Clear the search to see every form in this tab.'
              : empty.description,
            action:
              canManage && !search.search ? (
                <Button size='sm' onClick={() => void navigate({ to: '/surveys/new' })}>
                  <PlusIcon />
                  New form
                </Button>
              ) : undefined,
          }}
          card={(row) => (
            <div className='table-typography grid gap-2'>
              <div className='flex items-center justify-between gap-2'>
                <span className='min-w-0 truncate text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
                  {row.title}
                </span>
                <StatusPill
                  tone={toPillTone(STATUS[row.status].tone)}
                  label={STATUS[row.status].label}
                />
              </div>
              <span className='text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                {row.audience_label}
                {row.status !== 'draft' &&
                  ` · ${row.counts.answered} / ${row.counts.recipients} answered`}
                {row.closes_at && ` · closes ${formatDateTime(row.closes_at)}`}
              </span>
            </div>
          )}
          pagination={
            list.data
              ? {
                  page: search.page,
                  limit: list.data.limit,
                  total: list.data.total,
                  label: 'forms',
                  onPageChange: (page) =>
                    navigate({ search: (prev) => ({ ...prev, page }), replace: true }),
                }
              : undefined
          }
        />
      </Card>
      {managing && <TemplatesModal onClose={() => setManaging(false)} />}
    </Page>
  )
}
