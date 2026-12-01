import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { ErrorState, DetailList } from '@/components/common/display'
import { FormField } from '@/components/common/form-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatDateTime } from '@/lib/format'
import {
  canteenPeopleApi,
  useCanteenPeopleMutation,
  useFeedbackItem,
  type Feedback,
  type FeedbackStatus,
} from '../api-people'
import {
  FEEDBACK_ACTION,
  FEEDBACK_CATEGORY,
  FEEDBACK_KIND,
  FEEDBACK_NEXT,
  FEEDBACK_STATUS,
} from '../labels-people'
import { RatingStars } from './feedback-rating'

export function FeedbackDetailSheet({
  feedbackId,
  canManage,
  onClose,
}: {
  feedbackId: number | undefined
  canManage: boolean
  onClose: () => void
}) {
  const [shownId, setShownId] = useState(feedbackId)
  if (feedbackId && feedbackId !== shownId) setShownId(feedbackId)
  const query = useFeedbackItem(shownId)
  const data = query.data

  return (
    <Sheet open={Boolean(feedbackId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{data?.subject ?? 'Feedback'}</SheetTitle>
          <SheetDescription>
            {data
              ? `${FEEDBACK_KIND[data.kind].label} · ${FEEDBACK_CATEGORY[data.category]} · ${formatDateTime(data.created_at)}`
              : 'Loading'}
          </SheetDescription>
        </SheetHeader>
        <SheetBody>
          {query.isError && !data ? (
            <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
          ) : !data ? (
            <div className='grid gap-3'>
              <Skeleton className='h-20' />
              <Skeleton className='h-40' />
            </div>
          ) : (
            <FeedbackBody key={data.id} feedback={data} canManage={canManage} />
          )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}

function FeedbackBody({ feedback, canManage }: { feedback: Feedback; canManage: boolean }) {
  const [target, setTarget] = useState<FeedbackStatus | null>(null)
  const change = useCanteenPeopleMutation(
    (input: { status: FeedbackStatus; resolution?: string }) =>
      canteenPeopleApi.feedbackStatus(feedback.id, input)
  )
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<{ resolution: string }>({ defaultValues: { resolution: feedback.resolution ?? '' } })
  const status = FEEDBACK_STATUS[feedback.status]
  const next = canManage ? FEEDBACK_NEXT[feedback.status] : []
  const needsResolution = target === 'resolved'

  const apply = async (status: FeedbackStatus, resolution?: string) => {
    try {
      await change.mutateAsync({ status, resolution: resolution || undefined })
      alerts.success(`Marked ${FEEDBACK_STATUS[status].label.toLowerCase()}`)
      setTarget(null)
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.code === 'FEEDBACK_RESOLUTION_REQUIRED') {
        setTarget('resolved')
        setError('resolution', { message: apiError.message })
        return
      }
      if (apiError.code === 'FEEDBACK_STATUS_INVALID') {
        setError('root', { message: apiError.message })
        alerts.error(apiError.message)
        return
      }
      alerts.error(apiError.message)
    }
  }

  const choose = (status: FeedbackStatus) => {
    if (status === 'resolved') setTarget('resolved')
    else void apply(status)
  }

  const submitResolution = handleSubmit((values) => apply('resolved', values.resolution.trim()))

  return (
    <div className='grid gap-5'>
      <div className='flex flex-wrap items-center gap-2'>
        <Badge tone={status.tone} dot>
          {status.label}
        </Badge>
        <Badge tone={FEEDBACK_KIND[feedback.kind].tone}>{FEEDBACK_KIND[feedback.kind].label}</Badge>
        <RatingStars value={feedback.rating} />
      </div>

      <p className='text-sm whitespace-pre-wrap'>{feedback.message}</p>

      <DetailList
        items={[
          { label: 'Category', value: FEEDBACK_CATEGORY[feedback.category] },
          { label: 'Diner', value: feedback.diner_id ? `#${feedback.diner_id}` : '—' },
          { label: 'Order', value: feedback.order_id ? `#${feedback.order_id}` : '—' },
          { label: 'Logged', value: formatDateTime(feedback.created_at) },
          ...(feedback.resolved_at
            ? [{ label: 'Resolved', value: formatDateTime(feedback.resolved_at) }]
            : []),
        ]}
      />

      {feedback.resolution && (
        <div className='grid gap-1 rounded-lg border bg-muted/40 p-3'>
          <span className='text-xs font-semibold text-muted-foreground'>Resolution</span>
          <p className='text-sm whitespace-pre-wrap'>{feedback.resolution}</p>
        </div>
      )}

      {next.length > 0 && (
        <div className='grid gap-3'>
          <div className='flex flex-wrap gap-2'>
            {next.map((value) => (
              <Button
                key={value}
                size='sm'
                variant={value === 'resolved' || value === 'in_progress' ? 'default' : 'outline'}
                loading={change.isPending && change.variables?.status === value}
                onClick={() => choose(value)}
              >
                {FEEDBACK_ACTION[value]}
              </Button>
            ))}
          </div>
          {errors.root?.message && (
            <p role='alert' className='text-sm font-medium text-destructive'>
              {errors.root.message}
            </p>
          )}
          {needsResolution && (
            <form noValidate onSubmit={submitResolution} className='grid gap-3'>
              <FormField
                id='fb-resolution'
                label='Resolution'
                required
                error={errors.resolution?.message}
                hint='What was done about it. Shown on the record.'
              >
                <Textarea
                  id='fb-resolution'
                  maxLength={2000}
                  aria-invalid={Boolean(errors.resolution)}
                  {...register('resolution', {
                    validate: (value) => value.trim().length > 0 || 'Describe the resolution',
                  })}
                />
              </FormField>
              <div className='flex gap-2'>
                <Button type='submit' size='sm' loading={change.isPending}>
                  Mark resolved
                </Button>
                <Button type='button' size='sm' variant='ghost' onClick={() => setTarget(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
