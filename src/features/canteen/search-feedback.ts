import { z } from 'zod'
import { FEEDBACK_CATEGORIES, FEEDBACK_KINDS, FEEDBACK_STATUSES } from './api-people'

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined)

export const canteenFeedbackSearchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  search: z.string().trim().max(100).optional().catch(undefined),
  kind: z.enum(FEEDBACK_KINDS).optional().catch(undefined),
  category: z.enum(FEEDBACK_CATEGORIES).optional().catch(undefined),
  status: z.enum(FEEDBACK_STATUSES).optional().catch(undefined),
  rating: z.coerce.number().int().min(1).max(5).optional().catch(undefined),
  from: date,
  to: date,
  sort: z
    .enum(['created_at', 'rating', 'status', 'category', 'resolved_at'])
    .optional()
    .catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
  open: z.coerce.number().int().min(1).optional().catch(undefined),
})
export type CanteenFeedbackSearch = z.infer<typeof canteenFeedbackSearchSchema>
