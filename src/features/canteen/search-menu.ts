import { z } from 'zod'
import { MEAL_KINDS, MEAL_SLOTS } from './api-menu'

export const CANTEEN_MENU_TABS = ['items', 'categories', 'meals', 'daily'] as const
export type CanteenMenuTab = (typeof CANTEEN_MENU_TABS)[number]

const flag = z.boolean().optional().catch(undefined)
const DATE = /^\d{4}-\d{2}-\d{2}$/

export const canteenMenuSearchSchema = z.object({
  tab: z.enum(CANTEEN_MENU_TABS).catch('items'),
  page: z.coerce.number().int().min(1).catch(1),
  search: z.string().trim().max(100).optional().catch(undefined),
  category_id: z.coerce.number().int().min(1).optional().catch(undefined),
  is_veg: flag,
  available: flag,
  active: flag,
  kind: z.enum(MEAL_KINDS).optional().catch(undefined),
  sort: z.enum(['name', 'price', 'sort_order', 'created_at']).optional().catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
  date: z.string().regex(DATE).optional().catch(undefined),
  slot: z.enum(MEAL_SLOTS).optional().catch(undefined),
})

export type CanteenMenuSearch = z.infer<typeof canteenMenuSearchSchema>
export type CanteenMenuSearchPatch = Partial<Omit<CanteenMenuSearch, 'tab'>>
