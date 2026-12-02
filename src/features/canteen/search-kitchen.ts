import { z } from 'zod'
import { BATCH_STATUSES, MEAL_SLOTS } from './api-supply'

export const CANTEEN_KITCHEN_TABS = ['queue', 'batches', 'tables'] as const
export type CanteenKitchenTab = (typeof CANTEEN_KITCHEN_TABS)[number]

const DATE = /^\d{4}-\d{2}-\d{2}$/
const page = z.coerce.number().int().min(1).optional().catch(undefined)

export const canteenKitchenSearchSchema = z.object({
  tab: z.enum(CANTEEN_KITCHEN_TABS).catch('queue'),
  date: z.string().regex(DATE).optional().catch(undefined),
  slot: z.enum(MEAL_SLOTS).optional().catch(undefined),
  status: z.enum(BATCH_STATUSES).optional().catch(undefined),
  page,
  search: z.string().trim().max(100).optional().catch(undefined),
  sort: z
    .string()
    .regex(/^[a-z_]+$/)
    .optional()
    .catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
})

export type CanteenKitchenSearch = z.infer<typeof canteenKitchenSearchSchema>
export type CanteenKitchenSearchPatch = Partial<Omit<CanteenKitchenSearch, 'tab'>>
