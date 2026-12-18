import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Check, CircleCheck, CircleOff, CircleX, Clock, Inbox, X } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { AppModal } from '@/components/common/app-modal'
import { DataTable, type Column } from '@/components/common/data-table'
import { FormField } from '@/components/common/form-field'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatDate, formatDateTime } from '@/lib/format'
import {
  attendanceApi,
  attendanceKeys,
  useMissedPunchInsights,
  useMissedPunches,
  type MissedPunch,
  type MissedPunchStatus,
} from '../api'
import { MISSED_PUNCH_STATUS } from '../labels'
import type { AttendanceSearch } from '../search'

const LIMIT = 20
const FORM_ID = 'missed-punch-decision-form'

type Decision = 'approve' | 'reject'

interface Deciding {
  punch: MissedPunch
  decision: Decision
}

const STATUS_OPTIONS = (Object.keys(MISSED_PUNCH_STATUS) as MissedPunchStatus[]).map((value) => ({
  value,
  label: MISSED_PUNCH_STATUS[value].label,
}))

const ROOT_ERRORS: Record<string, string> = {
  MISSED_PUNCH_NOT_PENDING: 'This request was already decided or cancelled. Refresh the list.',
  OWN_REQUEST: 'You cannot decide your own missed punch request.',
}

const timesText = (punch: MissedPunch) =>
  [
    punch.check_in_time ? `In ${punch.check_in_time}` : null,
    punch.check_out_time ? `Out ${punch.check_out_time}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

export function MissedPunchTab({
  search,
  canManage,
  onSearchChange,
}: {
  search: AttendanceSearch
  canManage: boolean
  onSearchChange: (patch: Partial<AttendanceSearch>) => void
}) {
  const [deciding, setDeciding] = useState<Deciding | null>(null)
  const page = search.mp_page ?? 1
  const status = search.mp_status
  const punches = useMissedPunches({
    page,
    limit: LIMIT,
    search: search.mp_search,
    status,
  })
  const insights = useMissedPunchInsights()
  const filtered = Boolean(search.mp_search) || Boolean(status)

  const setFilter = (patch: Partial<AttendanceSearch>) => onSearchChange({ mp_page: 1, ...patch })
  const toggleStatus = (value: MissedPunchStatus) =>
    setFilter({ mp_status: status === value ? undefined : value })

  const cards: Insight[] = [
    {
      key: 'pending',
      label: 'Waiting',
      value: insights.data?.pending ?? 0,
      hint: 'Requests to decide',
      icon: Clock,
      tone: insights.data?.pending ? 'warning' : 'neutral',
      active: status === 'pending',
      onClick: () => toggleStatus('pending'),
    },
    {
      key: 'approved',
      label: 'Approved',
      value: insights.data?.approved_recent ?? 0,
      hint: 'Last 30 days',
      icon: CircleCheck,
      tone: 'success',
      active: status === 'approved',
      onClick: () => toggleStatus('approved'),
    },
    {
      key: 'rejected',
      label: 'Rejected',
      value: insights.data?.rejected_recent ?? 0,
      hint: 'Last 30 days',
      icon: CircleX,
      tone: 'danger',
      active: status === 'rejected',
      onClick: () => toggleStatus('rejected'),
    },
  ]

  const actions = (punch: MissedPunch) =>
    canManage && punch.status === 'pending' ? (
      <span className='flex flex-wrap gap-1.5'>
        <Button
          size='sm'
          aria-label={`Approve missed punch for ${punch.staff.name}`}
          onClick={(event) => {
            event.stopPropagation()
            setDeciding({ punch, decision: 'approve' })
          }}
        >
          <Check className='size-3.5' />
          Approve
        </Button>
        <Button
          size='sm'
          variant='outline'
          aria-label={`Reject missed punch for ${punch.staff.name}`}
          className='text-destructive hover:bg-destructive/10'
          onClick={(event) => {
            event.stopPropagation()
            setDeciding({ punch, decision: 'reject' })
          }}
        >
          <X className='size-3.5' />
          Reject
        </Button>
      </span>
    ) : null

  const statusCell = (punch: MissedPunch) => (
    <span className='grid gap-0.5'>
      <Badge tone={MISSED_PUNCH_STATUS[punch.status].tone}>
        {MISSED_PUNCH_STATUS[punch.status].label}
      </Badge>
      {punch.decided_by && (
        <span className='text-xs text-muted-foreground'>by {punch.decided_by.name}</span>
      )}
      {punch.decision_note && (
        <span className='max-w-56 truncate text-xs text-muted-foreground'>
          Note: {punch.decision_note}
        </span>
      )}
    </span>
  )

  const columns: Column<MissedPunch>[] = [
    {
      key: 'staff',
      header: 'Staff',
      cell: (punch) => (
        <div className='grid min-w-0'>
          <span className='truncate text-sm font-semibold'>{punch.staff.name}</span>
          <span className='text-xs text-muted-foreground'>{punch.department ?? '—'}</span>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      cell: (punch) => <span className='text-sm'>{formatDate(punch.date)}</span>,
    },
    {
      key: 'times',
      header: 'Requested times',
      cell: (punch) => <span className='text-sm tabular-nums'>{timesText(punch)}</span>,
    },
    {
      key: 'reason',
      header: 'Reason',
      hideBelow: 'xl',
      cell: (punch) => (
        <span className='line-clamp-2 max-w-64 text-sm text-muted-foreground'>{punch.reason}</span>
      ),
    },
    { key: 'status', header: 'Status', cell: statusCell },
    {
      key: 'requested',
      header: 'Requested at',
      hideBelow: 'lg',
      cell: (punch) => (
        <span className='text-sm text-muted-foreground'>{formatDateTime(punch.created_at)}</span>
      ),
    },
    ...(canManage
      ? [{ key: 'actions', header: 'Actions', align: 'right' as const, cell: actions }]
      : []),
  ]

  const total = punches.data?.total

  return (
    <div className='grid gap-4'>
      <InsightCards items={cards} loading={insights.isLoading} />
      <Card className='overflow-hidden'>
        <ListToolbar
          compact
          summary={total !== undefined ? `${total} ${total === 1 ? 'request' : 'requests'}` : ''}
          onClear={
            filtered ? () => setFilter({ mp_search: undefined, mp_status: undefined }) : undefined
          }
        >
          <SearchBox
            value={search.mp_search ?? ''}
            onChange={(value) => setFilter({ mp_search: value || undefined })}
            placeholder='Staff name or reason'
            label='Search missed punch requests'
            compact
            showShortcut={false}
          />
          <FilterSelect
            id='missed-punch-status-filter'
            label='Filter by status'
            allLabel='Any status'
            value={status}
            options={STATUS_OPTIONS}
            onChange={(value) =>
              setFilter({ mp_status: (value ?? undefined) as MissedPunchStatus | undefined })
            }
          />
        </ListToolbar>
        <DataTable
          rows={punches.data?.items ?? []}
          columns={columns}
          rowKey={(punch) => punch.id}
          loading={punches.isFetching}
          error={punches.isError ? punches.error.message : null}
          onRetry={() => punches.refetch()}
          empty={{
            icon: filtered ? CircleOff : Inbox,
            title: filtered
              ? 'No missed punch requests match these filters'
              : 'No missed punch requests yet',
            description: filtered
              ? 'Try another name, or clear the filters.'
              : 'Staff ask from the Staff app when they forgot to check in or out.',
          }}
          card={(punch) => (
            <div className='grid gap-1.5'>
              <div className='flex items-start justify-between gap-2'>
                <span className='grid min-w-0'>
                  <span className='truncate font-bold'>{punch.staff.name}</span>
                  <span className='text-xs text-muted-foreground'>
                    {formatDate(punch.date)} · {timesText(punch)}
                  </span>
                </span>
                <Badge tone={MISSED_PUNCH_STATUS[punch.status].tone}>
                  {MISSED_PUNCH_STATUS[punch.status].label}
                </Badge>
              </div>
              <span className='text-sm'>{punch.reason}</span>
              {punch.decision_note && (
                <span className='text-xs text-muted-foreground'>
                  {punch.decided_by ? `${punch.decided_by.name}: ` : 'Note: '}
                  {punch.decision_note}
                </span>
              )}
              {actions(punch)}
            </div>
          )}
          pagination={{
            page,
            limit: LIMIT,
            total: total ?? 0,
            label: 'requests',
            onPageChange: (next) => onSearchChange({ mp_page: next }),
          }}
        />
      </Card>
      <DecisionModal target={deciding} onClose={() => setDeciding(null)} />
    </div>
  )
}

function DecisionModal({ target, onClose }: { target: Deciding | null; onClose: () => void }) {
  const [submitting, setSubmitting] = useState(false)
  const rejecting = target?.decision === 'reject'
  return (
    <AppModal
      open={Boolean(target)}
      onOpenChange={(open) => !open && onClose()}
      title={
        target
          ? `${rejecting ? 'Reject' : 'Approve'} missed punch for ${target.punch.staff.name}`
          : ''
      }
      description={
        target
          ? `${formatDate(target.punch.date)} · ${timesText(target.punch)} · ${target.punch.reason}`
          : undefined
      }
      formId={FORM_ID}
      submitText={rejecting ? 'Reject' : 'Approve'}
      loading={submitting}
      showSubmitShortcut={false}
    >
      {target && (
        <DecisionForm
          key={`${target.punch.id}-${target.decision}`}
          target={target}
          onSubmitting={setSubmitting}
          onDone={onClose}
        />
      )}
    </AppModal>
  )
}

const approveSchema = z.object({
  note: z.string().trim().max(255, 'Keep the note to 255 characters or less'),
})

const rejectSchema = z.object({
  note: z
    .string()
    .trim()
    .min(3, 'Give a reason of at least 3 characters')
    .max(255, 'Keep the reason to 255 characters or less'),
})

type DecisionValues = z.infer<typeof approveSchema>

function DecisionForm({
  target,
  onSubmitting,
  onDone,
}: {
  target: Deciding
  onSubmitting: (value: boolean) => void
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const rejecting = target.decision === 'reject'
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DecisionValues>({
    resolver: zodResolver(rejecting ? rejectSchema : approveSchema),
    defaultValues: { note: '' },
  })

  const submit = handleSubmit(async ({ note }) => {
    const { punch } = target
    onSubmitting(true)
    try {
      if (rejecting) await attendanceApi.rejectMissedPunch(punch.id, note)
      else await attendanceApi.approveMissedPunch(punch.id, note || null)
      alerts.success(
        rejecting
          ? `Missed punch rejected for ${punch.staff.name}`
          : `Missed punch approved for ${punch.staff.name}`
      )
      void queryClient.invalidateQueries({ queryKey: attendanceKeys.missedPunches() })
      void queryClient.invalidateQueries({ queryKey: [...attendanceKeys.all, 'staff-board'] })
      void queryClient.invalidateQueries({ queryKey: [...attendanceKeys.all, 'board'] })
      onDone()
    } catch (error) {
      const apiError = toApiError(error)
      const fieldError = apiError.fieldError('note')
      if (fieldError) {
        setError('note', { message: fieldError }, { shouldFocus: true })
        return
      }
      setError('root', { message: ROOT_ERRORS[apiError.code] ?? apiError.message })
      if (apiError.code === 'MISSED_PUNCH_NOT_PENDING')
        void queryClient.invalidateQueries({ queryKey: attendanceKeys.missedPunches() })
    } finally {
      onSubmitting(false)
    }
  })

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className='grid gap-4'>
      {errors.root?.message && (
        <p
          role='alert'
          className='rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive'
        >
          {errors.root.message}
        </p>
      )}
      <FormField
        id='missed-punch-note'
        label={rejecting ? 'Reason for rejecting' : 'Note (optional)'}
        required={rejecting}
        error={errors.note?.message}
        hint={
          rejecting
            ? 'The staff member sees this in the Staff app.'
            : 'Approving writes these times into that day’s attendance.'
        }
      >
        <Textarea
          id='missed-punch-note'
          autoFocus
          maxLength={255}
          placeholder={rejecting ? 'You were on leave that day' : 'Seen on CCTV'}
          aria-invalid={Boolean(errors.note) || undefined}
          {...register('note')}
        />
      </FormField>
    </form>
  )
}
