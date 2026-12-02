import type { UseFormSetError, FieldValues, Path } from 'react-hook-form'
import type { BadgeTone } from '@/components/ui/badge'
import type { ComboboxOption } from '@/components/common/combobox'
import { rupees } from '@/features/fees/labels'
import { toApiError } from '@/lib/api/errors'
import type {
  CardStatus,
  Diet,
  DinerStatus,
  DinerType,
  MealSlot,
  OrderChannel,
  OrderStatus,
  PaymentMode,
  PaymentStatus,
  TopupMode,
  WalletKind,
} from './api-sales'

export const money = rupees

export const MAX_MONEY = 1000000

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  placed: { label: 'Placed', tone: 'info' },
  preparing: { label: 'Preparing', tone: 'warning' },
  ready: { label: 'Ready', tone: 'success' },
  served: { label: 'Served', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
}

export const NEXT_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  placed: { status: 'preparing', label: 'Start preparing' },
  preparing: { status: 'ready', label: 'Mark ready' },
  ready: { status: 'served', label: 'Mark served' },
}

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  unpaid: { label: 'Unpaid', tone: 'warning' },
  paid: { label: 'Paid', tone: 'success' },
  refunded: { label: 'Refunded', tone: 'neutral' },
}

export const PAYMENT_MODE: Record<PaymentMode, string> = {
  wallet: 'Wallet',
  cash: 'Cash',
  upi: 'UPI',
  card: 'Card',
}

export const TOPUP_MODE: Record<TopupMode, string> = {
  cash: 'Cash',
  upi: 'UPI',
  card: 'Card',
  online: 'Online',
  fee_account: 'Fee account',
}

export const MEAL_SLOT: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snacks: 'Snacks',
  dinner: 'Dinner',
}

export const ORDER_CHANNEL: Record<OrderChannel, string> = {
  counter: 'Counter',
  preorder: 'Pre-order',
  table: 'Table',
}

export const DINER_TYPE: Record<DinerType, string> = {
  student: 'Student',
  staff: 'Staff',
}

export const DINER_STATUS: Record<DinerStatus, { label: string; tone: BadgeTone }> = {
  active: { label: 'Active', tone: 'success' },
  suspended: { label: 'Suspended', tone: 'warning' },
  left: { label: 'Left', tone: 'neutral' },
}

export const CARD_STATUS: Record<CardStatus, { label: string; tone: BadgeTone }> = {
  active: { label: 'Active', tone: 'success' },
  blocked: { label: 'Blocked', tone: 'danger' },
  lost: { label: 'Lost', tone: 'danger' },
  expired: { label: 'Expired', tone: 'neutral' },
}

export const DIET: Record<Diet, string> = {
  veg: 'Veg',
  non_veg: 'Non-veg',
  egg: 'Egg',
}

export const WALLET_KIND: Record<WalletKind, { label: string; tone: BadgeTone }> = {
  topup: { label: 'Top-up', tone: 'success' },
  purchase: { label: 'Purchase', tone: 'neutral' },
  refund: { label: 'Refund', tone: 'info' },
  adjustment: { label: 'Adjustment', tone: 'warning' },
  reversal: { label: 'Reversal', tone: 'info' },
}

export function recordOptions(record: Record<string, string | { label: string }>) {
  return Object.entries(record).map(([value, entry]) => ({
    value,
    label: typeof entry === 'string' ? entry : entry.label,
  }))
}

export const ORDER_STATUS_OPTIONS = recordOptions(ORDER_STATUS)
export const PAYMENT_STATUS_OPTIONS = recordOptions(PAYMENT_STATUS)
export const PAYMENT_MODE_OPTIONS = recordOptions(PAYMENT_MODE)
export const TOPUP_MODE_OPTIONS = recordOptions(TOPUP_MODE)
export const MEAL_SLOT_OPTIONS = recordOptions(MEAL_SLOT)
export const DINER_TYPE_OPTIONS = recordOptions(DINER_TYPE)
export const DINER_STATUS_OPTIONS = recordOptions(DINER_STATUS)
export const CARD_STATUS_OPTIONS = recordOptions(CARD_STATUS)
export const DIET_OPTIONS = recordOptions(DIET)
export const WALLET_KIND_OPTIONS = recordOptions(WALLET_KIND)

export const ORDER_STATUS_FLOW = ['placed', 'preparing', 'ready', 'served'] as const

export const ERROR_MESSAGES: Record<string, string> = {
  WALLET_INSUFFICIENT:
    'The wallet balance is too low for this amount. Top up first or pay another way.',
  WALLET_DISABLED: 'Wallets are switched off in the canteen settings.',
  WALLET_NEEDS_DINER: 'A wallet payment needs an enrolled diner, not a walk-in.',
  WALLET_NOTE_REQUIRED: 'A note is required for this change.',
  WALLET_AMOUNT_INVALID: 'Enter a valid amount.',
  DAILY_LIMIT_EXCEEDED: 'This would go over the diner daily spending limit.',
  CARD_NOT_ACTIVE: 'This meal card is blocked, lost or expired.',
  CARD_NOT_FOUND: 'No meal card has this number.',
  CARD_QR_INVALID: 'This QR code is not valid.',
  DINER_NOT_ACTIVE: 'This diner is suspended or has left.',
  DINER_NOT_FOUND: 'Diner not found.',
  DINER_EXISTS: 'This person is already enrolled.',
  WALK_IN_NOT_ALLOWED: 'Walk-in orders are switched off in the canteen settings.',
  CANTEEN_CLOSED: 'The canteen is closed or not taking orders now.',
  SLOT_NOT_ALLOWED: 'This diner is not enrolled for this meal slot.',
  ITEM_SOLD_OUT: 'One of the items is sold out.',
  ITEM_UNAVAILABLE: 'One of the items is not available.',
  ITEM_NOT_ON_MENU: 'One of the items is not on the menu today.',
  ORDER_ALREADY_PAID: 'This order is already paid.',
  ORDER_CANCELLED: 'This order is cancelled.',
  ORDER_NOT_PAID: 'Only a paid order can be refunded.',
  ORDER_STATUS_INVALID: 'The order cannot move to that status.',
  PAYMENT_AMOUNT_MISMATCH: 'The amount must equal the order total.',
  CANCEL_REASON_REQUIRED: 'Give a reason to cancel.',
  ORDER_TOTAL_INVALID: 'The discount cannot be more than the bill.',
}

export function errorMessage(error: unknown) {
  const apiError = toApiError(error)
  return ERROR_MESSAGES[apiError.code] ?? apiError.message
}

export function applyFormError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: Path<T>[],
  codes: Partial<Record<string, Path<T>>> = {}
) {
  const apiError = toApiError(error)
  let mapped = false
  apiError.fieldErrors.forEach((item) => {
    const field = fields.find((name) => name === item.field)
    if (!field) return
    setError(field, { message: item.message }, { shouldFocus: !mapped })
    mapped = true
  })
  const codeField = codes[apiError.code]
  if (codeField) {
    setError(codeField, { message: errorMessage(error) }, { shouldFocus: !mapped })
    mapped = true
  }
  if (!mapped) setError('root', { message: errorMessage(error) })
}

export function amountField(label: string, max = MAX_MONEY) {
  return (value: string) => {
    const text = value.trim()
    if (!text) return `Enter the ${label}`
    if (!/^\d+(\.\d{1,2})?$/.test(text)) return 'Use a number with at most 2 decimals'
    const number = Number(text)
    if (number <= 0) return 'Enter more than 0'
    if (number > max) return `Enter up to ${money(max)}`
    return undefined
  }
}

export function todayIso() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function personLine(person: {
  admission_no: string | null
  employee_no: string | null
  class_name: string | null
  section_name: string | null
}) {
  const place = [person.class_name, person.section_name].filter(Boolean).join('-')
  return [person.admission_no ?? person.employee_no, place].filter(Boolean).join(' · ')
}

export function dinerOption(diner: {
  id: number
  card_no: string
  person: { name: string }
  wallet_balance: number
}): ComboboxOption {
  return {
    value: String(diner.id),
    label: diner.person.name,
    hint: `${diner.card_no} · ${money(diner.wallet_balance)}`,
  }
}

export function slotsToList(value: string | null) {
  return value ? value.split(',').filter(Boolean) : []
}

export function slotsText(value: string | null) {
  const list = slotsToList(value)
  return list.length
    ? list.map((slot) => MEAL_SLOT[slot as MealSlot] ?? slot).join(', ')
    : 'All slots'
}

export const round2 = (value: number) => Math.round(value * 100) / 100

export function billFor(
  lines: { unit_price: number; quantity: number }[],
  taxPercent: number,
  discount: number
) {
  const subtotal = round2(lines.reduce((sum, line) => sum + line.unit_price * line.quantity, 0))
  const discount_amount = round2(Math.min(Math.max(discount, 0), subtotal))
  const tax_amount = round2(((subtotal - discount_amount) * taxPercent) / 100)
  return {
    subtotal,
    discount_amount,
    tax_amount,
    total_amount: round2(subtotal - discount_amount + tax_amount),
  }
}

export interface CartLine {
  key: string
  kind: 'item' | 'meal'
  id: number
  name: string
  price: number
  quantity: number
}

const MAX_QUANTITY = 50

export function changeCart(lines: CartLine[], line: Omit<CartLine, 'quantity'>, delta: number) {
  const existing = lines.find((entry) => entry.key === line.key)
  const quantity = Math.min(MAX_QUANTITY, Math.max(0, (existing?.quantity ?? 0) + delta))
  if (!quantity) return lines.filter((entry) => entry.key !== line.key)
  if (existing)
    return lines.map((entry) => (entry.key === line.key ? { ...entry, quantity } : entry))
  return [...lines, { ...line, quantity }]
}
