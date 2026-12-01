import {
  BarChart3,
  CalendarClock,
  Clock,
  CreditCard,
  Layers,
  MessageSquareHeart,
  PackageSearch,
  ShoppingBasket,
  Trash2,
  TrendingUp,
  UtensilsCrossed,
  UsersRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { BadgeTone } from '@/components/ui/badge'
import { formatNumber } from '@/lib/format'
import type {
  CanteenAttendanceStatus,
  CanteenReportName,
  CanteenStaffRole,
  CanteenStaffStatus,
  FeedbackCategory,
  FeedbackKind,
  FeedbackStatus,
} from './api-people'

export type Tone = { label: string; tone: BadgeTone }

export const labelOptions = <T extends string>(labels: Record<T, string>) =>
  (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }))

export const toneOptions = <T extends string>(labels: Record<T, Tone>) =>
  (Object.entries(labels) as [T, Tone][]).map(([value, item]) => ({ value, label: item.label }))

export const money = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : `₹${formatNumber(value, value % 1 ? 2 : 0)}`

export const percentText = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : `${formatNumber(value, 1)}%`

export const humanize = (key: string) => {
  const text = key.replace(/[_-]/g, ' ').trim()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Not given'
}

export const hourLabel = (hour: number) => {
  const suffix = hour < 12 ? 'am' : 'pm'
  const base = hour % 12 === 0 ? 12 : hour % 12
  return `${base} ${suffix}`
}

export const STAFF_ROLE: Record<CanteenStaffRole, string> = {
  manager: 'Manager',
  cook: 'Cook',
  helper: 'Helper',
  cashier: 'Cashier',
  server: 'Server',
  cleaner: 'Cleaner',
}

export const STAFF_STATUS: Record<CanteenStaffStatus, Tone> = {
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'warning' },
  left: { label: 'Left', tone: 'neutral' },
}

export const ATTENDANCE_STATUS: Record<CanteenAttendanceStatus, Tone & { short: string }> = {
  present: { label: 'Present', tone: 'success', short: 'P' },
  half_day: { label: 'Half day', tone: 'warning', short: 'H' },
  absent: { label: 'Absent', tone: 'danger', short: 'A' },
  leave: { label: 'Leave', tone: 'info', short: 'L' },
}

export const FEEDBACK_KIND: Record<FeedbackKind, Tone> = {
  feedback: { label: 'Feedback', tone: 'info' },
  complaint: { label: 'Complaint', tone: 'danger' },
}

export const FEEDBACK_CATEGORY: Record<FeedbackCategory, string> = {
  food_quality: 'Food quality',
  hygiene: 'Hygiene',
  service: 'Service',
  price: 'Price',
  quantity: 'Quantity',
  other: 'Other',
}

export const FEEDBACK_STATUS: Record<FeedbackStatus, Tone> = {
  open: { label: 'Open', tone: 'danger' },
  in_progress: { label: 'In progress', tone: 'warning' },
  resolved: { label: 'Resolved', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
}

export const FEEDBACK_NEXT: Record<FeedbackStatus, FeedbackStatus[]> = {
  open: ['in_progress', 'resolved'],
  in_progress: ['resolved'],
  resolved: ['closed', 'open'],
  closed: [],
}

export const FEEDBACK_ACTION: Record<FeedbackStatus, string> = {
  open: 'Reopen',
  in_progress: 'Start work',
  resolved: 'Resolve',
  closed: 'Close',
}

export const SLOT_LABEL: Record<string, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snacks: 'Snacks',
  dinner: 'Dinner',
  unspecified: 'No slot',
}

export const PAYMENT_MODE_LABEL: Record<string, string> = {
  wallet: 'Wallet',
  cash: 'Cash',
  upi: 'UPI',
  card: 'Card',
}

export const RATING_VALUES = [5, 4, 3, 2, 1] as const

export const MAX_REPORT_DAYS = 366

export const REPORT_META: Record<
  CanteenReportName,
  { label: string; description: string; icon: LucideIcon }
> = {
  sales: {
    label: 'Sales',
    description: 'Daily orders, revenue, tax, discounts and refunds',
    icon: BarChart3,
  },
  items: {
    label: 'Items',
    description: 'Best and slowest selling dishes',
    icon: UtensilsCrossed,
  },
  categories: {
    label: 'Categories',
    description: 'Sales share by food category',
    icon: Layers,
  },
  'payment-modes': {
    label: 'Payment modes',
    description: 'Collections by wallet, cash, UPI and card',
    icon: CreditCard,
  },
  slots: {
    label: 'Meal slots',
    description: 'Orders and revenue per meal slot',
    icon: CalendarClock,
  },
  'peak-hours': {
    label: 'Peak hours',
    description: 'Orders by hour of the day',
    icon: Clock,
  },
  wallet: {
    label: 'Wallet',
    description: 'Top-ups, spend, liability and low balances',
    icon: Wallet,
  },
  stock: {
    label: 'Stock',
    description: 'Valuation, low stock and consumption',
    icon: PackageSearch,
  },
  purchases: {
    label: 'Purchases',
    description: 'Spend by supplier and by day',
    icon: ShoppingBasket,
  },
  waste: {
    label: 'Waste',
    description: 'Waste cost by reason and item',
    icon: Trash2,
  },
  staff: {
    label: 'Staff',
    description: 'Attendance rate and wage cost',
    icon: UsersRound,
  },
  feedback: {
    label: 'Feedback',
    description: 'Ratings trend and complaint resolution',
    icon: MessageSquareHeart,
  },
  'profit-summary': {
    label: 'Profit summary',
    description: 'Revenue less purchases, waste and wages',
    icon: TrendingUp,
  },
}

export const DASHBOARD_PATHS = {
  orders: '/canteen/orders',
  wallet: '/canteen/wallet',
  stock: '/canteen/stock',
  kitchen: '/canteen/kitchen',
  staff: '/canteen/staff',
  feedback: '/canteen/feedback',
} as const
