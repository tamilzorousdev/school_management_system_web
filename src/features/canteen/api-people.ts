import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Paginated } from '@/lib/api/client'
import { downloadFile } from '@/lib/files'

export const CANTEEN_STAFF_ROLES = [
  'manager',
  'cook',
  'helper',
  'cashier',
  'server',
  'cleaner',
] as const
export type CanteenStaffRole = (typeof CANTEEN_STAFF_ROLES)[number]

export const CANTEEN_STAFF_STATUSES = ['active', 'inactive', 'left'] as const
export type CanteenStaffStatus = (typeof CANTEEN_STAFF_STATUSES)[number]

export const CANTEEN_ATTENDANCE_STATUSES = ['present', 'absent', 'half_day', 'leave'] as const
export type CanteenAttendanceStatus = (typeof CANTEEN_ATTENDANCE_STATUSES)[number]

export const FEEDBACK_KINDS = ['feedback', 'complaint'] as const
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]

export const FEEDBACK_CATEGORIES = [
  'food_quality',
  'hygiene',
  'service',
  'price',
  'quantity',
  'other',
] as const
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]

export const FEEDBACK_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number]

export interface CountBy {
  key: string
  count: number
}

export interface CanteenStaff {
  id: number
  name: string
  mobile: string | null
  role: CanteenStaffRole
  staff_id: number | null
  joined_on: string | null
  daily_wage: number | null
  status: CanteenStaffStatus
  address: string | null
  created_at: string
}

export interface CanteenStaffInput {
  name: string
  mobile?: string
  role: CanteenStaffRole
  staff_id?: number
  joined_on?: string
  daily_wage?: number
  status?: CanteenStaffStatus
  address?: string
}

export interface CanteenStaffUpdate {
  name?: string
  mobile?: string | null
  role?: CanteenStaffRole
  staff_id?: number | null
  joined_on?: string
  daily_wage?: number | null
  status?: CanteenStaffStatus
  address?: string | null
}

export interface CanteenStaffInsights {
  total: number
  active: number
  inactive: number
  by_role: CountBy[]
}

export interface StaffListParams {
  page?: number
  limit?: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  role?: CanteenStaffRole
  status?: CanteenStaffStatus
}

export interface AttendanceMark {
  canteen_staff_id: number
  status: CanteenAttendanceStatus
  check_in_at?: string
  check_out_at?: string
  note?: string
}

export interface RosterRow {
  canteen_staff_id: number
  name: string
  role: CanteenStaffRole
  daily_wage: number | null
  attendance_id: number | null
  status: CanteenAttendanceStatus | null
  check_in_at: string | null
  check_out_at: string | null
  note: string | null
}

export interface RosterSummary {
  total: number
  present: number
  half_day: number
  absent: number
  leave: number
  unmarked: number
}

export interface Roster {
  date: string
  summary: RosterSummary
  rows: RosterRow[]
}

export interface AttendanceSummaryRow {
  canteen_staff_id: number
  name: string
  role: CanteenStaffRole
  present: number
  half_day: number
  absent: number
  leave: number
  marked_days: number
  attendance_rate: number
}

export interface AttendanceSummary {
  from: string
  to: string
  rows: AttendanceSummaryRow[]
}

export interface CalendarDay {
  date: string
  status: CanteenAttendanceStatus | null
  check_in_at: string | null
  check_out_at: string | null
  note: string | null
}

export interface StaffMonth {
  canteen_staff_id: number
  name: string
  month: string
  daily_wage: number | null
  present: number
  half_day: number
  absent: number
  leave: number
  attendance_rate: number
  wage_estimate: number
  days: CalendarDay[]
}

export interface Feedback {
  id: number
  kind: FeedbackKind
  category: FeedbackCategory
  rating: number | null
  subject: string
  message: string
  diner_id: number | null
  order_id: number | null
  status: FeedbackStatus
  resolution: string | null
  resolved_at: string | null
  resolved_by: number | null
  created_at: string
}

export interface FeedbackInput {
  kind: FeedbackKind
  category: FeedbackCategory
  rating?: number
  subject: string
  message: string
  diner_id?: number
  order_id?: number
}

export interface FeedbackStatusInput {
  status: FeedbackStatus
  resolution?: string
}

export interface FeedbackListParams {
  page?: number
  limit?: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  kind?: FeedbackKind
  category?: FeedbackCategory
  status?: FeedbackStatus
  rating?: number
  from?: string
  to?: string
}

export interface RatingDistribution {
  '1': number
  '2': number
  '3': number
  '4': number
  '5': number
}

export interface FeedbackInsights {
  total: number
  by_status: CountBy[]
  by_kind: CountBy[]
  average_rating: number | null
  rating_distribution: RatingDistribution
  top_categories: CountBy[]
}

export interface DashboardOrders {
  total: number
  placed: number
  preparing: number
  ready: number
  served: number
  cancelled: number
}

export interface DashboardTopItem {
  name: string
  quantity: number
  revenue: number
}

export interface DashboardSlot {
  slot: string
  orders: number
  revenue: number
}

export interface DashboardDay {
  date: string
  revenue: number
  orders: number
}

export interface CanteenDashboard {
  date: string
  orders: DashboardOrders
  sales: { revenue: number; average_order_value: number; unpaid_amount: number }
  tokens_waiting: number
  top_items: DashboardTopItem[]
  sales_by_slot: DashboardSlot[]
  wallet: { liability: number; topups_today: number; low_balance_diners: number }
  stock: { low_or_out_items: number; out_of_stock_items: number; expiring_items: number }
  waste_cost: number
  open_complaints: number
  staff: { total: number; present: number; absent: number; unmarked: number }
  tables_occupied: number
  revenue_last_7_days: DashboardDay[]
}

export interface ReportRange {
  from?: string
  to?: string
}

interface Period {
  from: string
  to: string
}

export interface SalesDay {
  date: string
  orders: number
  revenue: number
  tax: number
  discount: number
  refunds: number
}

export interface SalesReport extends Period {
  totals: SalesDay
  daily: SalesDay[]
}

export interface ItemSalesRow {
  food_item_id: number | null
  name: string
  category: string
  quantity: number
  revenue: number
}

export interface ItemsReport extends Period {
  top_by_quantity: ItemSalesRow[]
  top_by_revenue: ItemSalesRow[]
  bottom_by_quantity: ItemSalesRow[]
}

export interface CategorySalesRow {
  category: string
  quantity: number
  revenue: number
  share_percent: number
}

export interface CategoriesReport extends Period {
  rows: CategorySalesRow[]
}

export interface PaymentModeRow {
  mode: string
  payments: number
  collected: number
  refunded: number
  net: number
  share_percent: number
}

export interface PaymentModesReport extends Period {
  rows: PaymentModeRow[]
  wallet_vs_cash: { wallet: number; cash_and_other: number }
}

export interface SlotRow {
  slot: string
  orders: number
  revenue: number
  average_order_value: number
}

export interface SlotsReport extends Period {
  rows: SlotRow[]
}

export interface HourRow {
  hour: number
  orders: number
  revenue: number
}

export interface PeakHoursReport extends Period {
  peak_hour: number | null
  rows: HourRow[]
}

export interface WalletPersonRow {
  diner_id: number
  card_no: string
  name: string
  amount: number
}

export interface WalletReport extends Period {
  topups: number
  spend: number
  refunds: number
  liability: number
  top_spenders: WalletPersonRow[]
  low_balance: WalletPersonRow[]
}

export type StockLevel = 'out' | 'low' | 'ok'

export interface StockValuationRow {
  stock_item_id: number
  name: string
  unit: string
  quantity_on_hand: number
  reorder_level: number
  cost_per_unit: number
  value: number
  status: StockLevel
}

export interface StockConsumptionRow {
  stock_item_id: number
  name: string
  unit: string
  issued: number
  wasted: number
  cost: number
}

export interface StockReport extends Period {
  valuation: number
  low_items: number
  out_items: number
  attention_items: StockValuationRow[]
  consumption: StockConsumptionRow[]
}

export interface PurchaseSupplierRow {
  supplier_id: number
  name: string
  orders: number
  spend: number
}

export interface PurchaseDayRow {
  date: string
  orders: number
  spend: number
}

export interface PurchasesReport extends Period {
  total_spend: number
  by_supplier: PurchaseSupplierRow[]
  by_day: PurchaseDayRow[]
}

export interface WasteReasonRow {
  reason: string
  entries: number
  cost: number
}

export interface WasteItemRow {
  item_name: string
  quantity: number
  cost: number
}

export interface WasteReport extends Period {
  total_cost: number
  waste_percent_of_sales: number
  by_reason: WasteReasonRow[]
  by_item: WasteItemRow[]
}

export interface StaffReportRow {
  canteen_staff_id: number
  name: string
  role: string
  present: number
  half_day: number
  absent: number
  leave: number
  attendance_rate: number
  wage_cost: number
}

export interface StaffReport extends Period {
  wage_cost: number
  rows: StaffReportRow[]
}

export interface RatingTrendRow {
  date: string
  count: number
  average_rating: number | null
}

export interface ComplaintResolution {
  total: number
  resolved: number
  unresolved: number
  average_resolution_hours: number | null
}

export interface FeedbackReport extends Period {
  average_rating: number | null
  ratings_trend: RatingTrendRow[]
  complaints: ComplaintResolution
  by_category: CountBy[]
}

export interface ProfitSummary extends Period {
  revenue: number
  purchases: number
  waste: number
  wages: number
  profit: number
}

export const CANTEEN_REPORT_NAMES = [
  'sales',
  'items',
  'categories',
  'payment-modes',
  'slots',
  'peak-hours',
  'wallet',
  'stock',
  'purchases',
  'waste',
  'staff',
  'feedback',
  'profit-summary',
] as const
export type CanteenReportName = (typeof CANTEEN_REPORT_NAMES)[number]

export interface ReportMap {
  sales: SalesReport
  items: ItemsReport
  categories: CategoriesReport
  'payment-modes': PaymentModesReport
  slots: SlotsReport
  'peak-hours': PeakHoursReport
  wallet: WalletReport
  stock: StockReport
  purchases: PurchasesReport
  waste: WasteReport
  staff: StaffReport
  feedback: FeedbackReport
  'profit-summary': ProfitSummary
}

export const canteenPeopleKeys = {
  all: ['canteen-people'] as const,
  dashboard: (date?: string) => [...canteenPeopleKeys.all, 'dashboard', date ?? 'today'] as const,
  staff: (p: StaffListParams) => [...canteenPeopleKeys.all, 'staff', 'list', p] as const,
  staffInsights: () => [...canteenPeopleKeys.all, 'staff', 'insights'] as const,
  roster: (date?: string) =>
    [...canteenPeopleKeys.all, 'attendance', 'roster', date ?? ''] as const,
  summary: (p: ReportRange) => [...canteenPeopleKeys.all, 'attendance', 'summary', p] as const,
  month: (id: number, month?: string) =>
    [...canteenPeopleKeys.all, 'attendance', 'month', id, month ?? ''] as const,
  feedbackList: (p: FeedbackListParams) =>
    [...canteenPeopleKeys.all, 'feedback', 'list', p] as const,
  feedbackInsights: () => [...canteenPeopleKeys.all, 'feedback', 'insights'] as const,
  feedback: (id: number) => [...canteenPeopleKeys.all, 'feedback', 'one', id] as const,
  report: (name: CanteenReportName, p: ReportRange) =>
    [...canteenPeopleKeys.all, 'report', name, p] as const,
}

const REPORTS = '/admin/canteen/reports'

export const canteenPeopleApi = {
  dashboard: (date?: string) => api.get<CanteenDashboard>('/admin/canteen/dashboard', { date }),
  staffList: (p: StaffListParams) =>
    api.get<Paginated<CanteenStaff>>('/admin/canteen/staff', { ...p }),
  staffInsights: () => api.get<CanteenStaffInsights>('/admin/canteen/staff/insights'),
  staffCreate: (input: CanteenStaffInput) => api.post<CanteenStaff>('/admin/canteen/staff', input),
  staffUpdate: (id: number, input: CanteenStaffUpdate) =>
    api.patch<CanteenStaff>(`/admin/canteen/staff/${id}`, input),
  staffRemove: (id: number) => api.delete<null>(`/admin/canteen/staff/${id}`),
  roster: (date?: string) => api.get<Roster>('/admin/canteen/staff-attendance', { date }),
  saveRoster: (input: { date: string; marks: AttendanceMark[] }) =>
    api.put<Roster>('/admin/canteen/staff-attendance', input),
  checkIn: (canteen_staff_id: number) =>
    api.post<RosterRow>('/admin/canteen/staff-attendance/check-in', { canteen_staff_id }),
  checkOut: (canteen_staff_id: number) =>
    api.post<RosterRow>('/admin/canteen/staff-attendance/check-out', { canteen_staff_id }),
  attendanceSummary: (p: ReportRange) =>
    api.get<AttendanceSummary>('/admin/canteen/staff-attendance/summary', { ...p }),
  staffMonth: (id: number, month?: string) =>
    api.get<StaffMonth>(`/admin/canteen/staff-attendance/staff/${id}`, { month }),
  feedbackList: (p: FeedbackListParams) =>
    api.get<Paginated<Feedback>>('/admin/canteen/feedback', { ...p }),
  feedbackInsights: () => api.get<FeedbackInsights>('/admin/canteen/feedback/insights'),
  feedbackGet: (id: number) => api.get<Feedback>(`/admin/canteen/feedback/${id}`),
  feedbackCreate: (input: FeedbackInput) => api.post<Feedback>('/admin/canteen/feedback', input),
  feedbackStatus: (id: number, input: FeedbackStatusInput) =>
    api.patch<Feedback>(`/admin/canteen/feedback/${id}/status`, input),
  report: <K extends CanteenReportName>(name: K, p: ReportRange) =>
    api.get<ReportMap[K]>(`${REPORTS}/${name}`, { ...p }),
  exportSales: (p: ReportRange) =>
    downloadFile(
      `${REPORTS}/sales/export`,
      `canteen-sales-${p.from ?? 'start'}-to-${p.to ?? 'today'}.csv`,
      { ...p }
    ),
}

export function useCanteenDashboard(date?: string) {
  return useQuery({
    queryKey: canteenPeopleKeys.dashboard(date),
    queryFn: () => canteenPeopleApi.dashboard(date),
    placeholderData: keepPreviousData,
  })
}

export function useCanteenStaffList(p: StaffListParams) {
  return useQuery({
    queryKey: canteenPeopleKeys.staff(p),
    queryFn: () => canteenPeopleApi.staffList(p),
    placeholderData: keepPreviousData,
  })
}

export function useCanteenStaffInsights() {
  return useQuery({
    queryKey: canteenPeopleKeys.staffInsights(),
    queryFn: canteenPeopleApi.staffInsights,
  })
}

export function useRoster(date?: string) {
  return useQuery({
    queryKey: canteenPeopleKeys.roster(date),
    queryFn: () => canteenPeopleApi.roster(date),
    placeholderData: keepPreviousData,
  })
}

export function useAttendanceSummary(p: ReportRange) {
  return useQuery({
    queryKey: canteenPeopleKeys.summary(p),
    queryFn: () => canteenPeopleApi.attendanceSummary(p),
    placeholderData: keepPreviousData,
  })
}

export function useStaffMonth(id: number | undefined, month?: string) {
  return useQuery({
    queryKey: canteenPeopleKeys.month(id ?? 0, month),
    queryFn: () => canteenPeopleApi.staffMonth(id as number, month),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  })
}

export function useFeedbackList(p: FeedbackListParams) {
  return useQuery({
    queryKey: canteenPeopleKeys.feedbackList(p),
    queryFn: () => canteenPeopleApi.feedbackList(p),
    placeholderData: keepPreviousData,
  })
}

export function useFeedbackInsights() {
  return useQuery({
    queryKey: canteenPeopleKeys.feedbackInsights(),
    queryFn: canteenPeopleApi.feedbackInsights,
  })
}

export function useFeedbackItem(id: number | undefined) {
  return useQuery({
    queryKey: canteenPeopleKeys.feedback(id ?? 0),
    queryFn: () => canteenPeopleApi.feedbackGet(id as number),
    enabled: Boolean(id),
  })
}

export function useCanteenReport<K extends CanteenReportName>(
  name: K,
  p: ReportRange,
  enabled = true
) {
  return useQuery({
    queryKey: canteenPeopleKeys.report(name, p),
    queryFn: () => canteenPeopleApi.report(name, p),
    enabled,
    placeholderData: keepPreviousData,
    meta: { silent: true },
  })
}

export function useCanteenPeopleMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { silent: true },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: canteenPeopleKeys.all })
    },
  })
}
