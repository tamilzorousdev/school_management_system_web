import { z } from 'zod'
import { PURCHASE_STATUSES, STOCK_STATES, WASTE_REASONS } from './api-supply'

export const CANTEEN_STOCK_TABS = ['stock', 'suppliers', 'purchases', 'waste'] as const
export type CanteenStockTab = (typeof CANTEEN_STOCK_TABS)[number]

const DATE = /^\d{4}-\d{2}-\d{2}$/
const page = z.coerce.number().int().min(1).optional().catch(undefined)
const id = z.coerce.number().int().min(1).optional().catch(undefined)
const flag = z.boolean().optional().catch(undefined)
const date = z.string().regex(DATE).optional().catch(undefined)

export const canteenStockSearchSchema = z.object({
  tab: z.enum(CANTEEN_STOCK_TABS).catch('stock'),
  page,
  search: z.string().trim().max(100).optional().catch(undefined),
  sort: z
    .string()
    .regex(/^[a-z_]+$/)
    .optional()
    .catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
  state: z.enum(STOCK_STATES).optional().catch(undefined),
  expiring: flag,
  supplier_id: id,
  active: flag,
  status: z.enum(PURCHASE_STATUSES).optional().catch(undefined),
  reason: z.enum(WASTE_REASONS).optional().catch(undefined),
  from: date,
  to: date,
  open: id,
  movements: id,
})

export type CanteenStockSearch = z.infer<typeof canteenStockSearchSchema>
export type CanteenStockSearchPatch = Partial<Omit<CanteenStockSearch, 'tab'>>
