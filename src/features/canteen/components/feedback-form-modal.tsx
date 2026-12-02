import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { FormField } from '@/components/common/form-field'
import { SegmentedControl } from '@/components/common/segmented-control'
import { Input, Textarea } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { FormAlert } from '@/features/hostel/components/leave-form-parts'
import { applyApiError } from '@/features/hostel/components/leave-helpers'
import {
  canteenPeopleApi,
  FEEDBACK_CATEGORIES,
  FEEDBACK_KINDS,
  useCanteenPeopleMutation,
  type Feedback,
  type FeedbackCategory,
  type FeedbackKind,
} from '../api-people'
import { FEEDBACK_CATEGORY, FEEDBACK_KIND, labelOptions } from '../labels-people'
import { RatingPicker } from './feedback-rating'

const FORM_ID = 'canteen-feedback-form'

const optionalId = z
  .string()
  .trim()
  .refine((value) => !value || /^[1-9]\d*$/.test(value), 'Enter a whole number')

const schema = z
  .object({
    kind: z.enum(FEEDBACK_KINDS),
    category: z.enum(FEEDBACK_CATEGORIES, { message: 'Choose a category' }),
    rating: z.number().int().min(1).max(5).nullable(),
    subject: z
      .string()
      .trim()
      .min(2, 'Enter a short subject')
      .max(150, 'Keep it to 150 characters'),
    message: z
      .string()
      .trim()
      .min(2, 'Describe what happened')
      .max(2000, 'Keep it to 2000 characters'),
    diner_id: optionalId,
    order_id: optionalId,
  })
  .superRefine((values, ctx) => {
    if (values.kind === 'feedback' && values.rating === null) {
      ctx.addIssue({ code: 'custom', path: ['rating'], message: 'Give a rating from 1 to 5' })
    }
  })

type FormValues = z.infer<typeof schema>

const FIELDS = ['kind', 'category', 'rating', 'subject', 'message', 'diner_id', 'order_id'] as const

export function FeedbackFormModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (feedback: Feedback) => void
}) {
  const create = useCanteenPeopleMutation(canteenPeopleApi.feedbackCreate)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: 'feedback',
      category: '' as FeedbackCategory,
      rating: null,
      subject: '',
      message: '',
      diner_id: '',
      order_id: '',
    },
  })
  const kind = useWatch({ control, name: 'kind' })

  const submit = handleSubmit(async (values) => {
    try {
      const feedback = await create.mutateAsync({
        kind: values.kind,
        category: values.category,
        rating: values.kind === 'feedback' ? (values.rating ?? undefined) : undefined,
        subject: values.subject,
        message: values.message,
        diner_id: values.diner_id ? Number(values.diner_id) : undefined,
        order_id: values.order_id ? Number(values.order_id) : undefined,
      })
      alerts.success(values.kind === 'complaint' ? 'Complaint logged' : 'Feedback logged')
      onCreated(feedback)
      onClose()
    } catch (error) {
      applyApiError(error, setError, FIELDS, {
        FEEDBACK_RATING_REQUIRED: 'rating',
        DINER_NOT_FOUND: 'diner_id',
        ORDER_NOT_FOUND: 'order_id',
      })
    }
  })

  return (
    <AppModal
      open
      onOpenChange={(open) => !open && onClose()}
      title='Log feedback or a complaint'
      description='What a diner, parent or staff member told the canteen.'
      formId={FORM_ID}
      submitText='Save'
      loading={create.isPending}
      size='lg'
    >
      <form id={FORM_ID} noValidate onSubmit={submit} className='grid gap-4'>
        <FormAlert message={errors.root?.message} />
        <div className='grid gap-2'>
          <span className='text-xs font-semibold'>This is a</span>
          <Controller
            control={control}
            name='kind'
            render={({ field }) => (
              <SegmentedControl
                label='Kind'
                value={field.value}
                options={FEEDBACK_KINDS.map((value) => ({
                  value,
                  label: FEEDBACK_KIND[value].label,
                }))}
                onChange={(value: FeedbackKind) => field.onChange(value)}
                className='self-start'
              />
            )}
          />
        </div>
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField id='fb-category' label='Category' required error={errors.category?.message}>
            <Controller
              control={control}
              name='category'
              render={({ field }) => (
                <Combobox
                  id='fb-category'
                  label='Category'
                  value={field.value || undefined}
                  placeholder='Choose category'
                  options={labelOptions(FEEDBACK_CATEGORY)}
                  invalid={Boolean(errors.category)}
                  highlightSelected={false}
                  className='sm:w-full'
                  onChange={(value) => field.onChange(value ?? '')}
                />
              )}
            />
          </FormField>
          {kind === 'feedback' && (
            <FormField id='fb-rating' label='Rating' required error={errors.rating?.message}>
              <Controller
                control={control}
                name='rating'
                render={({ field }) => (
                  <RatingPicker
                    value={field.value}
                    invalid={Boolean(errors.rating)}
                    onChange={field.onChange}
                  />
                )}
              />
            </FormField>
          )}
        </div>
        <FormField id='fb-subject' label='Subject' required error={errors.subject?.message}>
          <Input
            id='fb-subject'
            autoComplete='off'
            maxLength={150}
            placeholder='Lunch was great'
            aria-invalid={Boolean(errors.subject)}
            {...register('subject')}
          />
        </FormField>
        <FormField id='fb-message' label='Details' required error={errors.message?.message}>
          <Textarea
            id='fb-message'
            maxLength={2000}
            aria-invalid={Boolean(errors.message)}
            {...register('message')}
          />
        </FormField>
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField
            id='fb-diner'
            label='Diner number'
            error={errors.diner_id?.message}
            hint='Optional. The diner this is about.'
          >
            <Input
              id='fb-diner'
              inputMode='numeric'
              autoComplete='off'
              aria-invalid={Boolean(errors.diner_id)}
              {...register('diner_id')}
            />
          </FormField>
          <FormField
            id='fb-order'
            label='Order number'
            error={errors.order_id?.message}
            hint='Optional. The order this is about.'
          >
            <Input
              id='fb-order'
              inputMode='numeric'
              autoComplete='off'
              aria-invalid={Boolean(errors.order_id)}
              {...register('order_id')}
            />
          </FormField>
        </div>
      </form>
    </AppModal>
  )
}
