import { z } from 'zod'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import type { ComboboxOption } from '@/components/common/combobox'
import type { BadgeTone } from '@/components/ui/badge'
import { config } from '@/config/env'
import { toApiError } from '@/lib/api/errors'
import type {
  AdjustKind,
  BatchStatus,
  BookingStatus,
  MealSlot,
  PurchaseStatus,
  StockMovementKind,
  StockState,
  StockUnit,
  TableStatus,
  WasteReason,
} from './api-supply'

export interface Tagged {
  label: string
  tone: BadgeTone
}

export const STOCK_UNIT: Record<StockUnit, string> = {
  kg: 'Kilogram',
  g: 'Gram',
  l: 'Litre',
  ml: 'Millilitre',
  pcs: 'Pieces',
  pack: 'Pack',
}

export const STOCK_STATE: Record<StockState, Tagged> = {
  out: { label: 'Out of stock', tone: 'danger' },
  low: { label: 'Low stock', tone: 'warning' },
  ok: { label: 'In stock', tone: 'success' },
}

export const PURCHASE_STATUS: Record<PurchaseStatus, Tagged> = {
  draft: { label: 'Draft', tone: 'neutral' },
  ordered: { label: 'Ordered', tone: 'info' },
  partial: { label: 'Partly received', tone: 'warning' },
  received: { label: 'Received', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
}

export const BATCH_STATUS: Record<BatchStatus, Tagged> = {
  planned: { label: 'Planned', tone: 'info' },
  cooking: { label: 'Cooking', tone: 'warning' },
  done: { label: 'Done', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
}

export const TABLE_STATUS: Record<TableStatus, Tagged> = {
  free: { label: 'Free', tone: 'success' },
  occupied: { label: 'Occupied', tone: 'danger' },
  reserved: { label: 'Reserved', tone: 'info' },
  cleaning: { label: 'Cleaning', tone: 'warning' },
}

export const BOOKING_STATUS: Record<BookingStatus, Tagged> = {
  reserved: { label: 'Reserved', tone: 'info' },
  seated: { label: 'Seated', tone: 'success' },
  completed: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
}

export const WASTE_REASON: Record<WasteReason, string> = {
  leftover: 'Leftover',
  expired: 'Expired',
  spoiled: 'Spoiled',
  preparation_error: 'Preparation error',
  returned: 'Returned',
}

export const MOVEMENT_KIND: Record<StockMovementKind, Tagged> = {
  purchase: { label: 'Purchase', tone: 'success' },
  issue: { label: 'Issued to kitchen', tone: 'info' },
  wastage: { label: 'Wastage', tone: 'danger' },
  adjustment: { label: 'Adjustment', tone: 'warning' },
  return: { label: 'Return', tone: 'neutral' },
}

export const MEAL_SLOT: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snacks: 'Snacks',
  dinner: 'Dinner',
}

export const ADJUST_KIND: Record<AdjustKind, string> = {
  adjustment: 'Correct the count',
  return: 'Return to stock',
  issue: 'Issue from stock',
}

type Labelled = string | { label: string }

export const options = <T extends string>(map: Record<T, Labelled>): ComboboxOption[] =>
  (Object.keys(map) as T[]).map((value) => ({
    value,
    label: typeof map[value] === 'string' ? map[value] : map[value].label,
  }))

export const STOCK_UNIT_OPTIONS: ComboboxOption[] = (Object.keys(STOCK_UNIT) as StockUnit[]).map(
  (unit) => ({ value: unit, label: `${STOCK_UNIT[unit]} (${unit})` })
)

export const SLOT_OPTIONS = (Object.keys(MEAL_SLOT) as MealSlot[]).map((value) => ({
  value,
  label: MEAL_SLOT[value],
}))

const rupee = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

export const money = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : rupee.format(value)

export const qty = (value: number | null | undefined, unit?: string) => {
  if (value === null || value === undefined) return '—'
  const text = value.toLocaleString('en-IN', { maximumFractionDigits: 3 })
  return unit ? `${text} ${unit}` : text
}

export const todayIso = () => new Date().toLocaleDateString('en-CA', { timeZone: config.timeZone })

export const shiftDate = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10)

export const monthStartIso = () => `${todayIso().slice(0, 8)}01`

export function currentSlot(): MealSlot {
  const hour = Number(
    new Date()
      .toLocaleTimeString('en-GB', {
        timeZone: config.timeZone,
        hour: '2-digit',
        hour12: false,
      })
      .slice(0, 2)
  )
  if (hour < 10) return 'breakfast'
  if (hour < 15) return 'lunch'
  if (hour < 18) return 'snacks'
  return 'dinner'
}

export const blankToNull = (value: string | undefined | null) => {
  const text = (value ?? '').trim()
  return text ? text : null
}

export const stringId = (value: number | null | undefined) =>
  value === null || value === undefined ? undefined : String(value)

export function pick<T extends string>(list: readonly T[], value: string | undefined) {
  return list.includes(value as T) ? (value as T) : undefined
}

export const expiryText = (days: number | null) => {
  if (days === null) return null
  if (days < 0) return `Expired ${-days}d ago`
  if (days === 0) return 'Expires today'
  return `Expires in ${days}d`
}

const DECIMAL = /^\d+(\.\d+)?$/

export const isDecimal = (value: string, places: number) =>
  DECIMAL.test(value.trim()) && (value.trim().split('.')[1]?.length ?? 0) <= places

export const quantityField = (places = 3, message = 'Enter a quantity above 0') =>
  z
    .string()
    .trim()
    .refine((value) => isDecimal(value, places) && Number(value) > 0, message)

export const zeroOrMoreField = (places = 3, message = 'Enter 0 or more') =>
  z
    .string()
    .trim()
    .refine((value) => isDecimal(value, places), message)

export const optionalDecimalField = (places = 2, message = 'Enter a valid amount') =>
  z
    .string()
    .trim()
    .refine((value) => !value || isDecimal(value, places), message)

export const optionalDateField = z
  .string()
  .trim()
  .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), 'Choose a date')

export function mapApiError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly string[],
  codes: Record<string, string> = {}
) {
  const apiError = toApiError(error)
  const codeField = codes[apiError.code]
  if (codeField) {
    setError(codeField as Path<T>, { message: apiError.message }, { shouldFocus: true })
    return
  }
  let mapped = false
  apiError.fieldErrors.forEach((fieldError) => {
    const known = fields.some(
      (name) => fieldError.field === name || fieldError.field.startsWith(`${name}.`)
    )
    if (!known) return
    setError(fieldError.field as Path<T>, { message: fieldError.message }, { shouldFocus: !mapped })
    mapped = true
  })
  if (!mapped) setError('root' as Path<T>, { message: apiError.message })
}
