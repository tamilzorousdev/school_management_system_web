import { z } from 'zod'
import { MEAL_SLOTS, ORDER_STATUSES, PAYMENT_MODES, PAYMENT_STATUSES } from './api-sales'

export const ORDER_TABS = ['orders', 'board', 'payments'] as const
export type OrderTab = (typeof ORDER_TABS)[number]

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined)

export const canteenOrdersSearchSchema = z.object({
  tab: z.enum(ORDER_TABS).catch('orders'),
  page: z.coerce.number().int().min(1).catch(1),
  search: z.string().trim().max(100).optional().catch(undefined),
  date,
  status: z.enum(ORDER_STATUSES).optional().catch(undefined),
  slot: z.enum(MEAL_SLOTS).optional().catch(undefined),
  payment_status: z.enum(PAYMENT_STATUSES).optional().catch(undefined),
  from: date,
  to: date,
  mode: z.enum(PAYMENT_MODES).optional().catch(undefined),
  refunds: z.boolean().optional().catch(undefined),
  sort: z
    .enum(['created_at', 'token_no', 'total_amount', 'status', 'amount', 'receipt_no'])
    .optional()
    .catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
})

export type CanteenOrdersSearch = z.infer<typeof canteenOrdersSearchSchema>
