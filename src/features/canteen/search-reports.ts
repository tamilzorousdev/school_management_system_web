import { z } from 'zod'
import { CANTEEN_REPORT_NAMES } from './api-people'

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined)

export const canteenReportsSearchSchema = z.object({
  tab: z.enum(CANTEEN_REPORT_NAMES).catch('sales'),
  from: date,
  to: date,
})
export type CanteenReportsSearch = z.infer<typeof canteenReportsSearchSchema>
