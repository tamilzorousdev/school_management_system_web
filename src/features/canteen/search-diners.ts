import { z } from 'zod'
import { CARD_STATUSES, DIETS, DINER_STATUSES, DINER_TYPES } from './api-sales'

export const canteenDinersSearchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  search: z.string().trim().max(100).optional().catch(undefined),
  person_type: z.enum(DINER_TYPES).optional().catch(undefined),
  status: z.enum(DINER_STATUSES).optional().catch(undefined),
  card_status: z.enum(CARD_STATUSES).optional().catch(undefined),
  diet: z.enum(DIETS).optional().catch(undefined),
  sort: z.enum(['created_at', 'name', 'card_no', 'wallet_balance']).optional().catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
})

export type CanteenDinersSearch = z.infer<typeof canteenDinersSearchSchema>
