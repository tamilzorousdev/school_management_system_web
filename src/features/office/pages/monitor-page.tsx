import { useMemo, useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import {
  BellRing,
  Building2,
  CalendarCheck,
  Clock,
  Eye,
  MessageSquareWarning,
  ShieldAlert,
  Wallet,
  UsersRound,
} from 'lucide-react'
import { RupeeCircleIcon } from '@/components/common/icon'
import { DataTable, type Column } from '@/components/common/data-table'
import { EmptyState, ErrorState } from '@/components/common/display'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { SegmentedControl } from '@/components/common/segmented-control'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useNow } from '@/hooks/use-now'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { timeAgo } from '@/lib/format'
import { cn } from '@/lib/utils'
import { officeApi, useMonitor, useOfficeMe, useOfficeMutation, type AoCard } from '../api'
import { AoDetailSheet } from '../components/ao-detail-sheet'
import { AO_FLAG, attendanceLine, rupees } from '../labels'

type AoFilter = 'all' | 'attention' | 'active' | 'inactive'

const route = getRouteApi('/_app/office/monitor')

export function OfficeMonitorPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/office/monitor' })
  const me = useOfficeMe()
  const allowed = me.data?.can_monitor !== false
  const monitor = useMonitor(allowed)
  const now = useNow(30_000)
  const [remindingId, setRemindingId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<AoFilter>('all')
  const [wingFilter, setWingFilter] = useState<string | undefined>(undefined)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const remind = useOfficeMutation((userId: number) => officeApi.remind(userId))

  useShortcut('app.refresh', () => void monitor.refetch())

  const setAo = (ao: number | undefined) => navigate({ search: { ao }, replace: !ao })

  const allAos = useMemo(() => monitor.data?.aos ?? [], [monitor.data?.aos])
  const wingOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const ao of allAos) {
      for (const wing of ao.wings) {
        map.set(String(wing.id), wing.name)
      }
    }
    return [...map.entries()].map(([value, label]) => ({ value, label }))
  }, [allAos])

  const filteredAos = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allAos.filter((ao) => {
      if (filter === 'attention' && ao.flags.length === 0) return false
      if (filter === 'active' && ao.inactive) return false
      if (filter === 'inactive' && !ao.inactive) return false
      if (wingFilter && !ao.wings.some((wing) => String(wing.id) === wingFilter)) return false
      if (q) {
        const wingText = ao.is_head ? 'head ao whole school' : ao.wings.map((w) => w.name).join(' ')
        if (!ao.user.name.toLowerCase().includes(q) && !wingText.toLowerCase().includes(q)) {
          return false
        }
      }
      return true
    })
  }, [allAos, filter, wingFilter, query])

  const totalPages = Math.max(1, Math.ceil(filteredAos.length / limit))
  const currentPage = Math.min(page, totalPages)
  const pagedAos = filteredAos.slice((currentPage - 1) * limit, currentPage * limit)
  const isFiltered = Boolean(query.trim() || filter !== 'all' || wingFilter)

  const sendReminder = async (card: AoCard) => {
    setRemindingId(card.user.id)
    try {
      const result = await remind.mutateAsync(card.user.id)
      alerts.success(result.message, {
        description: `${card.user.name} has ${result.pending} pending`,
      })
    } catch (error) {
      alerts.error(toApiError(error).message)
    } finally {
      setRemindingId(null)
    }
  }

  const summary = monitor.data?.summary
  const cards: Insight[] = [
    {
      key: 'pending',
      label: 'Pending approvals',
      value: summary?.pending.total ?? 0,
      hint: `${summary?.pending.overdue ?? 0} overdue`,
      icon: Clock,
      tone: summary?.pending.overdue ? 'danger' : 'primary',
    },
    {
      key: 'fees_today',
      label: 'Fees today',
      value: rupees(summary?.fees_today),
      icon: RupeeCircleIcon,
      tone: 'success',
    },
    {
      key: 'fees_month',
      label: 'Fees this month',
      value: rupees(summary?.fees_month),
      icon: Wallet,
      tone: 'success',
    },
    {
      key: 'attendance',
      label: 'Attendance marked',
      value: summary ? attendanceLine(summary.attendance) : '—',
      icon: CalendarCheck,
      tone:
        summary && summary.attendance.sections_marked < summary.attendance.sections_total
          ? 'warning'
          : 'info',
    },
    {
      key: 'grievances',
      label: 'Open grievances',
      value: summary?.open_grievances ?? 0,
      icon: MessageSquareWarning,
      tone: summary?.open_grievances ? 'warning' : 'neutral',
    },
    {
      key: 'unassigned',
      label: 'Wings with no AO',
      value: summary?.unassigned_wings.length ?? 0,
      hint: summary?.unassigned_wings.map((wing) => wing.name).join(', ') || 'All covered',
      icon: Building2,
      tone: summary?.unassigned_wings.length ? 'warning' : 'neutral',
    },
  ]

  const columns: Column<AoCard>[] = [
    {
      key: 'ao',
      header: 'AO',
      cell: (row) => (
        <div className='grid min-w-0'>
          <span className='truncate font-semibold text-slate-900 dark:text-slate-100'>
            {row.user.name}
          </span>
          <span className='text-xs text-muted-foreground'>
            {row.is_head ? 'Head AO · whole school' : row.mobile}
          </span>
        </div>
      ),
    },
    {
      key: 'wings',
      header: 'WINGS',
      cell: (row) => (
        <span className='text-sm text-muted-foreground'>
          {row.is_head ? 'Whole school' : row.wings.map((wing) => wing.name).join(', ') || '—'}
        </span>
      ),
    },
    {
      key: 'last_active',
      header: 'LAST ACTIVE',
      hideBelow: 'lg',
      cell: (row) => (
        <span
          className={cn(
            'tabular text-xs',
            row.inactive ? 'font-medium text-destructive' : 'text-muted-foreground'
          )}
        >
          {row.last_active_at ? timeAgo(row.last_active_at, now) : 'Never'}
        </span>
      ),
    },
    {
      key: 'pending',
      header: 'PENDING',
      align: 'right',
      cell: (row) => (
        <span className='inline-flex items-center justify-end gap-1.5 tabular'>
          <span className={cn('font-semibold', row.pending.total > 0 && 'text-warning')}>
            {row.pending.total}
          </span>
          {row.pending.overdue > 0 && (
            <Badge tone='danger'>{row.pending.overdue} overdue</Badge>
          )}
        </span>
      ),
    },
    {
      key: 'collected',
      header: 'COLLECTED',
      align: 'right',
      hideBelow: 'xl',
      cell: (row) => (
        <span className='tabular text-xs'>
          <span className='font-semibold text-foreground'>
            {rupees(row.fees_collected_today)}
          </span>
          <span className='text-muted-foreground'> · {rupees(row.fees_collected_month)}</span>
        </span>
      ),
    },
    {
      key: 'fee_due',
      header: 'FEE DUE',
      align: 'right',
      hideBelow: 'lg',
      cell: (row) => (
        <span className={cn('tabular font-medium', row.fee_due > 0 && 'text-warning')}>
          {rupees(row.fee_due)}
        </span>
      ),
    },
    {
      key: 'attendance',
      header: 'ATTENDANCE',
      cell: (row) => (
        <span
          className={cn(
            'tabular text-xs',
            row.attendance.sections_total > 0 &&
              row.attendance.sections_marked < row.attendance.sections_total
              ? 'font-medium text-warning'
              : 'text-muted-foreground'
          )}
        >
          {attendanceLine(row.attendance)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      hideBelow: 'xl',
      cell: (row) =>
        row.flags.length ? (
          <Badge tone={AO_FLAG[row.flags[0]]?.tone ?? 'neutral'} dot>
            {AO_FLAG[row.flags[0]]?.label ?? row.flags[0]}
          </Badge>
        ) : (
          <Badge tone='success' dot>
            On track
          </Badge>
        ),
    },
    {
      key: 'action',
      header: 'ACTION',
      align: 'right',
      cell: (row) => (
        <div className='inline-flex items-center justify-end gap-1'>
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label={`Open ${row.user.name}`}
            title='View details'
            className='text-slate-500 hover:bg-[#EAF7F0] hover:text-[#127D48] dark:text-slate-400 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400'
            onClick={(event) => {
              event.stopPropagation()
              setAo(row.user.id)
            }}
          >
            <Eye className='size-4' />
          </Button>
          {row.pending.total > 0 && (
            <Button
              variant='ghost'
              size='icon-sm'
              aria-label={`Remind ${row.user.name}`}
              title='Send reminder'
              loading={remindingId === row.user.id}
              onClick={(event) => {
                event.stopPropagation()
                void sendReminder(row)
              }}
            >
              <BellRing className='size-4' />
            </Button>
          )}
        </div>
      ),
    },
  ]

  const forbidden =
    me.data?.can_monitor === false || (monitor.isError && monitor.error.code === 'HEAD_AO_ONLY')

  return (
    <Page>
      <PageHeader
        eyebrow='Office'
        title='AO monitor'
        description='How every AO is doing today: approvals waiting, fees collected, attendance marked and when they were last active.'
      />
      {forbidden ? (
        <Card>
          <EmptyState
            icon={ShieldAlert}
            title='Only the head AO, principal and admin see this'
            description={
              monitor.isError ? monitor.error.message : 'Wing AOs see their own wings only.'
            }
          />
        </Card>
      ) : monitor.isError ? (
        <Card>
          <ErrorState message={monitor.error.message} onRetry={() => monitor.refetch()} />
        </Card>
      ) : (
        <>
          <InsightCards items={cards} loading={monitor.isPending} />
          <Card className='overflow-hidden'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
              <div className='flex flex-wrap items-center gap-3'>
                <h2 className='font-bold'>Administrative officers</h2>
                <SegmentedControl
                  label='Filter AOs'
                  value={filter}
                  onChange={(value) => {
                    setFilter(value)
                    setPage(1)
                  }}
                  options={[
                    { value: 'all', label: 'All' },
                    { value: 'attention', label: 'Needs attention' },
                    { value: 'active', label: 'Active' },
                    { value: 'inactive', label: 'Inactive' },
                  ]}
                />
              </div>
              <span className='tabular text-xs text-muted-foreground'>
                {filteredAos.length} of {allAos.length} AOs
              </span>
            </div>
            <ListToolbar
              compact
              summary={`${filteredAos.length} ${filteredAos.length === 1 ? 'AO' : 'AOs'}`}
              onClear={
                isFiltered
                  ? () => {
                      setQuery('')
                      setFilter('all')
                      setWingFilter(undefined)
                      setPage(1)
                    }
                  : undefined
              }
            >
              <SearchBox
                value={query}
                onChange={(value) => {
                  setQuery(value)
                  setPage(1)
                }}
                placeholder='Search AO name or wing'
                label='Search AOs'
                compact
                showShortcut={false}
              />
              {wingOptions.length > 0 && (
                <FilterSelect
                  id='ao-wing-filter'
                  label='Filter by wing'
                  allLabel='All wings'
                  value={wingFilter}
                  options={wingOptions}
                  onChange={(value) => {
                    setWingFilter(value)
                    setPage(1)
                  }}
                />
              )}
            </ListToolbar>
            <DataTable
              rows={pagedAos}
              columns={columns}
              rowKey={(row) => row.user.id}
              loading={monitor.isFetching}
              error={null}
              onRowClick={(row) => setAo(row.user.id)}
              pagination={{
                page: currentPage,
                limit,
                total: filteredAos.length,
                label: 'AOs',
                onPageChange: setPage,
                onLimitChange: (next) => {
                  setLimit(next)
                  setPage(1)
                },
                limitOptions: [10, 20, 50],
              }}
              empty={
                isFiltered
                  ? {
                      icon: UsersRound,
                      title: 'No AOs match these filters',
                      description: 'Try another search or clear the filters.',
                    }
                  : {
                      icon: UsersRound,
                      title: 'No AOs yet',
                      description: 'Give a user the AO role, then set their wings under Wings & AOs.',
                    }
              }
              card={(row) => (
                <div className='table-typography grid gap-2'>
                  <div className='flex items-start justify-between gap-2'>
                    <div className='grid min-w-0'>
                      <span className='truncate text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
                        {row.user.name}
                      </span>
                      <span className='truncate text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                        {row.is_head
                          ? 'Head AO · whole school'
                          : row.wings.map((wing) => wing.name).join(', ') || '—'}
                      </span>
                    </div>
                    {row.flags.length ? (
                      <Badge tone={AO_FLAG[row.flags[0]]?.tone ?? 'neutral'} dot>
                        {AO_FLAG[row.flags[0]]?.label ?? row.flags[0]}
                      </Badge>
                    ) : (
                      <Badge tone='success' dot>
                        On track
                      </Badge>
                    )}
                  </div>
                  <div className='flex flex-wrap items-center justify-between gap-2 text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                    <span>
                      Pending {row.pending.total} · Due {rupees(row.fee_due)} ·{' '}
                      {attendanceLine(row.attendance)}
                    </span>
                    {row.pending.total > 0 && (
                      <Button
                        size='sm'
                        variant='ghost'
                        loading={remindingId === row.user.id}
                        onClick={(event) => {
                          event.stopPropagation()
                          void sendReminder(row)
                        }}
                      >
                        <BellRing className='size-3.5' />
                        Remind
                      </Button>
                    )}
                  </div>
                </div>
              )}
            />
          </Card>
        </>
      )}
      <AoDetailSheet
        userId={forbidden ? undefined : search.ao}
        fallback={monitor.data?.aos.find((card) => card.user.id === search.ao)}
        onClose={() => setAo(undefined)}
        onRemind={sendReminder}
        reminding={remindingId !== null && remindingId === search.ao}
      />
    </Page>
  )
}
