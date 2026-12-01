import { z } from 'zod'
import { CANTEEN_STAFF_ROLES, CANTEEN_STAFF_STATUSES } from './api-people'

const id = z.coerce.number().int().min(1).optional().catch(undefined)
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined)
const month = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
  .optional()
  .catch(undefined)

export const CANTEEN_STAFF_TABS = ['staff', 'attendance'] as const
export type CanteenStaffTab = (typeof CANTEEN_STAFF_TABS)[number]

export const CANTEEN_ATTENDANCE_VIEWS = ['roster', 'summary'] as const
export type CanteenAttendanceView = (typeof CANTEEN_ATTENDANCE_VIEWS)[number]

export const canteenStaffSearchSchema = z.object({
  tab: z.enum(CANTEEN_STAFF_TABS).catch('staff'),
  view: z.enum(CANTEEN_ATTENDANCE_VIEWS).catch('roster'),
  page: z.coerce.number().int().min(1).catch(1),
  search: z.string().trim().max(100).optional().catch(undefined),
  role: z.enum(CANTEEN_STAFF_ROLES).optional().catch(undefined),
  status: z.enum(CANTEEN_STAFF_STATUSES).optional().catch(undefined),
  sort: z
    .enum(['created_at', 'name', 'role', 'joined_on', 'daily_wage'])
    .optional()
    .catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
  date,
  from: date,
  to: date,
  month,
  member: id,
})
export type CanteenStaffSearch = z.infer<typeof canteenStaffSearchSchema>

export type CanteenStaffSetSearch = (patch: Partial<CanteenStaffSearch>) => void
