import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Paginated } from '@/lib/api/client'

export const CANTEEN_BASE = '/admin/canteen'

export const DINER_TYPES = ['student', 'staff'] as const
export type DinerType = (typeof DINER_TYPES)[number]
export const CARD_STATUSES = ['active', 'blocked', 'lost', 'expired'] as const
export type CardStatus = (typeof CARD_STATUSES)[number]
export const DINER_STATUSES = ['active', 'suspended', 'left'] as const
export type DinerStatus = (typeof DINER_STATUSES)[number]
export const DIETS = ['veg', 'non_veg', 'egg'] as const
export type Diet = (typeof DIETS)[number]
export const WALLET_KINDS = ['topup', 'purchase', 'refund', 'adjustment', 'reversal'] as const
export type WalletKind = (typeof WALLET_KINDS)[number]
export const PAYMENT_MODES = ['wallet', 'cash', 'upi', 'card'] as const
export type PaymentMode = (typeof PAYMENT_MODES)[number]
export const TOPUP_MODES = ['cash', 'upi', 'card', 'online', 'fee_account'] as const
export type TopupMode = (typeof TOPUP_MODES)[number]
export const ORDER_CHANNELS = ['counter', 'preorder', 'table'] as const
export type OrderChannel = (typeof ORDER_CHANNELS)[number]
export const ORDER_STATUSES = ['placed', 'preparing', 'ready', 'served', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]
export const MEAL_SLOTS = ['breakfast', 'lunch', 'snacks', 'dinner'] as const
export type MealSlot = (typeof MEAL_SLOTS)[number]

export interface DinerPerson {
  id: number
  name: string
  admission_no: string | null
  employee_no: string | null
  class_name: string | null
  section_name: string | null
}

export interface Diner {
  id: number
  person_type: DinerType
  student_id: number | null
  staff_id: number | null
  person: DinerPerson
  card_no: string
  card_status: CardStatus
  card_version: number
  card_issued_at: string | null
  wallet_balance: number
  daily_limit: number | null
  diet: Diet
  allergies: string | null
  meal_slots: string | null
  status: DinerStatus
  notes: string | null
}

export interface RecentOrder {
  id: number
  order_no: string
  token_label: string
  order_date: string
  status: OrderStatus
  total_amount: number
  payment_status: PaymentStatus
}

export interface DinerDetail extends Diner {
  today_spend: number
  recent_orders: RecentOrder[]
}

export interface DinerInsights {
  total: number
  students: number
  staff: number
  active: number
  blocked_cards: number
  low_balance: number
}

export interface DinerListParams {
  page: number
  limit: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  person_type?: DinerType
  status?: DinerStatus
  card_status?: CardStatus
  diet?: Diet
  class_id?: number
}

export interface DinerInput {
  person_type: DinerType
  student_id?: number
  staff_id?: number
  diet?: Diet
  allergies?: string
  meal_slots?: string
  daily_limit?: number
  notes?: string
}

export interface DinerUpdate {
  diet?: Diet
  allergies?: string | null
  meal_slots?: string | null
  daily_limit?: number | null
  notes?: string | null
}

export interface CardBlockInput {
  reason: string
  card_status?: 'blocked' | 'lost'
}

export interface WalletTransaction {
  id: number
  diner_id: number
  kind: WalletKind
  amount: number
  balance_after: number
  mode: TopupMode | null
  reference: string | null
  order_id: number | null
  note: string | null
  created_at: string
}

export interface WalletResult {
  diner_id: number
  wallet_balance: number
  transaction: WalletTransaction
}

export interface TopupInput {
  diner_id: number
  amount: number
  mode: TopupMode
  reference?: string
  note?: string
}

export interface WalletRefundInput {
  diner_id: number
  amount: number
  note?: string
}

export interface WalletAdjustmentInput {
  diner_id: number
  amount: number
  note: string
}

export interface LowBalance {
  diner_id: number
  name: string
  person_type: DinerType
  card_no: string
  wallet_balance: number
}

export interface WalletSummary {
  total_liability: number
  topups_today: number
  spend_today: number
  diners: number
  low_balance: number
}

export interface WalletTransactionParams {
  page: number
  limit: number
  sort?: string
  order?: 'asc' | 'desc'
  kind?: WalletKind
}

export interface OrderLineInput {
  food_item_id?: number
  meal_id?: number
  quantity: number
}

export interface OrderInput {
  diner_id?: number
  customer_name?: string
  channel?: OrderChannel
  slot?: MealSlot
  counter_id?: number
  table_id?: number
  items: OrderLineInput[]
  payment_mode?: PaymentMode
  discount_amount?: number
  note?: string
}

export interface OrderItem {
  id: number
  food_item_id: number | null
  meal_id: number | null
  name: string
  unit_price: number
  quantity: number
  line_total: number
}

export interface Payment {
  id: number
  order_id: number
  receipt_no: string
  mode: PaymentMode
  amount: number
  reference: string | null
  is_refund: boolean
  created_at: string
}

export interface Order {
  id: number
  order_no: string
  token_no: number
  token_label: string
  order_date: string
  slot: MealSlot | null
  diner_id: number | null
  customer_name: string | null
  channel: OrderChannel
  status: OrderStatus
  subtotal: number
  tax_amount: number
  discount_amount: number
  total_amount: number
  paid_amount: number
  payment_status: PaymentStatus
  counter_id: number | null
  table_id: number | null
  note: string | null
  ready_at: string | null
  served_at: string | null
  cancelled_at: string | null
  cancel_reason: string | null
  created_at: string
  item_count: number
}

export interface OrderDetail extends Order {
  items: OrderItem[]
  payments: Payment[]
  person: DinerPerson | null
  card_no: string | null
}

export interface OrderPlaced extends OrderDetail {
  warnings: string[]
}

export interface OrderListParams {
  page: number
  limit: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  date?: string
  status?: OrderStatus
  slot?: MealSlot
  payment_status?: PaymentStatus
  diner_id?: number
  counter_id?: number
}

export interface TokenBoard {
  date: string
  preparing: string[]
  ready: string[]
}

export interface OrderInsights {
  date: string
  total: number
  placed: number
  preparing: number
  ready: number
  served: number
  cancelled: number
  revenue: number
  unpaid_amount: number
}

export interface PayOrderInput {
  mode: PaymentMode
  amount?: number
  reference?: string
}

export interface ReceiptLine {
  name: string
  unit_price: number
  quantity: number
  line_total: number
}

export interface Receipt {
  order_no: string
  token_label: string
  order_date: string
  customer: string | null
  card_no: string | null
  lines: ReceiptLine[]
  subtotal: number
  discount_amount: number
  tax_amount: number
  total_amount: number
  paid_amount: number
  payment_status: PaymentStatus
  payments: Payment[]
  footer: string | null
}

export interface PaymentLedger extends Payment {
  order_no: string
  token_label: string
}

export interface PaymentModeTotal {
  mode: PaymentMode
  collections: number
  refunds: number
  net: number
}

export interface PaymentSummary {
  from: string
  to: string
  by_mode: PaymentModeTotal[]
  collections: number
  refunds: number
  net: number
}

export interface PaymentListParams {
  page: number
  limit: number
  sort?: string
  order?: 'asc' | 'desc'
  from?: string
  to?: string
  mode?: PaymentMode
  is_refund?: boolean
}

export interface SalesFoodItem {
  id: number
  category_id: number
  category_name: string
  name: string
  code: string | null
  price: number
  is_veg: boolean
  allergens: string | null
  available: boolean
  active: boolean
}

export interface SalesMeal {
  id: number
  name: string
  code: string | null
  price: number
  active: boolean
  item_total: number
  saving: number
}

export interface SalesSettings {
  opens_at: string
  closes_at: string
  accepts_orders: boolean
  wallet_enabled: boolean
  allow_negative_balance: boolean
  allow_walk_in: boolean
  low_balance_limit: number
  tax_percent: number
}

export interface SalesCounter {
  id: number
  name: string
  active: boolean
}

export interface MenuParams {
  search?: string
  limit: number
}

export const canteenSalesKeys = {
  all: ['canteen-sales'] as const,
  dinerList: (p: DinerListParams) => [...canteenSalesKeys.all, 'diners', p] as const,
  dinerInsights: () => [...canteenSalesKeys.all, 'diner-insights'] as const,
  diner: (id: number | null) => [...canteenSalesKeys.all, 'diner', id] as const,
  card: (cardNo: string) => [...canteenSalesKeys.all, 'card', cardNo] as const,
  orderList: (p: OrderListParams) => [...canteenSalesKeys.all, 'orders', p] as const,
  orderInsights: (date?: string) => [...canteenSalesKeys.all, 'order-insights', date] as const,
  order: (id: number | null) => [...canteenSalesKeys.all, 'order', id] as const,
  board: (date?: string) => [...canteenSalesKeys.all, 'board', date] as const,
  receipt: (id: number | null) => [...canteenSalesKeys.all, 'receipt', id] as const,
  payments: (p: PaymentListParams) => [...canteenSalesKeys.all, 'payments', p] as const,
  paymentSummary: (from?: string, to?: string) =>
    [...canteenSalesKeys.all, 'payment-summary', from, to] as const,
  walletSummary: () => [...canteenSalesKeys.all, 'wallet-summary'] as const,
  lowBalance: (p: { page: number; limit: number }) =>
    [...canteenSalesKeys.all, 'low-balance', p] as const,
  walletTransactions: (dinerId: number | null, p: WalletTransactionParams) =>
    [...canteenSalesKeys.all, 'wallet-transactions', dinerId, p] as const,
  menuItems: (p: MenuParams) => [...canteenSalesKeys.all, 'menu-items', p] as const,
  menuMeals: (p: MenuParams) => [...canteenSalesKeys.all, 'menu-meals', p] as const,
  settings: () => [...canteenSalesKeys.all, 'settings'] as const,
  counters: () => [...canteenSalesKeys.all, 'counters'] as const,
}

export const canteenSalesApi = {
  dinerList: (p: DinerListParams) => api.get<Paginated<Diner>>(`${CANTEEN_BASE}/diners`, { ...p }),
  dinerInsights: () => api.get<DinerInsights>(`${CANTEEN_BASE}/diners/insights`),
  diner: (id: number) => api.get<DinerDetail>(`${CANTEEN_BASE}/diners/${id}`),
  cardLookup: (cardNo: string) =>
    api.get<DinerDetail>(`${CANTEEN_BASE}/cards/lookup`, { card_no: cardNo }),
  enrol: (input: DinerInput) => api.post<DinerDetail>(`${CANTEEN_BASE}/diners`, input),
  updateDiner: (id: number, input: DinerUpdate) =>
    api.patch<DinerDetail>(`${CANTEEN_BASE}/diners/${id}`, input),
  setDinerStatus: (id: number, status: DinerStatus) =>
    api.patch<DinerDetail>(`${CANTEEN_BASE}/diners/${id}/status`, { status }),
  replaceCard: (id: number) =>
    api.post<DinerDetail>(`${CANTEEN_BASE}/diners/${id}/card/replace`, {}),
  blockCard: (id: number, input: CardBlockInput) =>
    api.post<DinerDetail>(`${CANTEEN_BASE}/diners/${id}/card/block`, input),
  unblockCard: (id: number) =>
    api.post<DinerDetail>(`${CANTEEN_BASE}/diners/${id}/card/unblock`, {}),
  orderList: (p: OrderListParams) => api.get<Paginated<Order>>(`${CANTEEN_BASE}/orders`, { ...p }),
  orderInsights: (date?: string) =>
    api.get<OrderInsights>(`${CANTEEN_BASE}/orders/insights`, { date }),
  order: (id: number) => api.get<OrderDetail>(`${CANTEEN_BASE}/orders/${id}`),
  board: (date?: string) => api.get<TokenBoard>(`${CANTEEN_BASE}/orders/board`, { date }),
  placeOrder: (input: OrderInput) => api.post<OrderPlaced>(`${CANTEEN_BASE}/orders`, input),
  changeStatus: (id: number, input: { status: OrderStatus; reason?: string }) =>
    api.patch<OrderDetail>(`${CANTEEN_BASE}/orders/${id}/status`, input),
  pay: (id: number, input: PayOrderInput) =>
    api.post<Payment>(`${CANTEEN_BASE}/orders/${id}/pay`, input),
  refundOrder: (id: number, reason: string) =>
    api.post<Payment>(`${CANTEEN_BASE}/orders/${id}/refund`, { reason }),
  receipt: (id: number) => api.get<Receipt>(`${CANTEEN_BASE}/orders/${id}/receipt`),
  payments: (p: PaymentListParams) =>
    api.get<Paginated<PaymentLedger>>(`${CANTEEN_BASE}/payments`, { ...p }),
  paymentSummary: (from?: string, to?: string) =>
    api.get<PaymentSummary>(`${CANTEEN_BASE}/payments/summary`, { from, to }),
  walletSummary: () => api.get<WalletSummary>(`${CANTEEN_BASE}/wallet/summary`),
  lowBalance: (p: { page: number; limit: number }) =>
    api.get<Paginated<LowBalance>>(`${CANTEEN_BASE}/wallet/low-balance`, { ...p }),
  walletTransactions: (dinerId: number, p: WalletTransactionParams) =>
    api.get<Paginated<WalletTransaction>>(`${CANTEEN_BASE}/wallet/${dinerId}/transactions`, {
      ...p,
    }),
  topup: (input: TopupInput) => api.post<WalletResult>(`${CANTEEN_BASE}/wallet/topup`, input),
  walletRefund: (input: WalletRefundInput) =>
    api.post<WalletResult>(`${CANTEEN_BASE}/wallet/refund`, input),
  adjustment: (input: WalletAdjustmentInput) =>
    api.post<WalletResult>(`${CANTEEN_BASE}/wallet/adjustment`, input),
  menuItems: (p: MenuParams) =>
    api.get<Paginated<SalesFoodItem>>(`${CANTEEN_BASE}/items`, {
      ...p,
      available: true,
      active: true,
    }),
  menuMeals: (p: MenuParams) =>
    api.get<Paginated<SalesMeal>>(`${CANTEEN_BASE}/meals`, { ...p, active: true }),
  settings: () => api.get<SalesSettings>(`${CANTEEN_BASE}/settings`),
  counters: () =>
    api.get<Paginated<SalesCounter>>(`${CANTEEN_BASE}/counters`, { active: true, limit: 100 }),
  studentSearch: (search: string) =>
    api.get<Paginated<StudentOption>>('/admin/students', {
      page: 1,
      limit: 20,
      search,
      status: 'active',
    }),
  staffSearch: (search: string) =>
    api.get<Paginated<StaffOption>>('/admin/staff', {
      page: 1,
      limit: 20,
      search,
      status: 'active',
    }),
}

export interface StudentOption {
  id: number
  admission_no: string
  full_name: string
  class: { id: number; name: string } | null
  section: { id: number; name: string } | null
}

export interface StaffOption {
  id: number
  employee_no: string
  name: string
  designation: string
}

export function useDiners(p: DinerListParams, enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.dinerList(p),
    queryFn: () => canteenSalesApi.dinerList(p),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useDinerInsights(enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.dinerInsights(),
    queryFn: canteenSalesApi.dinerInsights,
    enabled,
  })
}

export function useDiner(id: number | null) {
  return useQuery({
    queryKey: canteenSalesKeys.diner(id),
    queryFn: () => canteenSalesApi.diner(id as number),
    enabled: id !== null,
  })
}

export function useCardLookup(cardNo: string) {
  return useQuery({
    queryKey: canteenSalesKeys.card(cardNo),
    queryFn: () => canteenSalesApi.cardLookup(cardNo),
    enabled: cardNo.length > 0,
    retry: false,
    staleTime: 0,
  })
}

export function useOrders(p: OrderListParams, enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.orderList(p),
    queryFn: () => canteenSalesApi.orderList(p),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useOrderInsights(date: string | undefined, enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.orderInsights(date),
    queryFn: () => canteenSalesApi.orderInsights(date),
    enabled,
  })
}

export function useOrder(id: number | null) {
  return useQuery({
    queryKey: canteenSalesKeys.order(id),
    queryFn: () => canteenSalesApi.order(id as number),
    enabled: id !== null,
  })
}

export function useTokenBoard(date: string | undefined, enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.board(date),
    queryFn: () => canteenSalesApi.board(date),
    refetchInterval: 15_000,
    enabled,
  })
}

export function useReceipt(id: number | null) {
  return useQuery({
    queryKey: canteenSalesKeys.receipt(id),
    queryFn: () => canteenSalesApi.receipt(id as number),
    enabled: id !== null,
  })
}

export function usePayments(p: PaymentListParams, enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.payments(p),
    queryFn: () => canteenSalesApi.payments(p),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function usePaymentSummary(from?: string, to?: string, enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.paymentSummary(from, to),
    queryFn: () => canteenSalesApi.paymentSummary(from, to),
    enabled,
  })
}

export function useWalletSummary(enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.walletSummary(),
    queryFn: canteenSalesApi.walletSummary,
    enabled,
  })
}

export function useLowBalance(p: { page: number; limit: number }, enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.lowBalance(p),
    queryFn: () => canteenSalesApi.lowBalance(p),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useWalletTransactions(
  dinerId: number | null,
  p: WalletTransactionParams,
  enabled = true
) {
  return useQuery({
    queryKey: canteenSalesKeys.walletTransactions(dinerId, p),
    queryFn: () => canteenSalesApi.walletTransactions(dinerId as number, p),
    placeholderData: keepPreviousData,
    enabled: enabled && dinerId !== null,
  })
}

export function useSalesMenuItems(p: MenuParams, enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.menuItems(p),
    queryFn: () => canteenSalesApi.menuItems(p),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useSalesMenuMeals(p: MenuParams, enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.menuMeals(p),
    queryFn: () => canteenSalesApi.menuMeals(p),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useSalesSettings(enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.settings(),
    queryFn: canteenSalesApi.settings,
    enabled,
  })
}

export function useSalesCounters(enabled = true) {
  return useQuery({
    queryKey: canteenSalesKeys.counters(),
    queryFn: canteenSalesApi.counters,
    enabled,
  })
}

export function useStudentOptions(search: string, enabled = true) {
  return useQuery({
    queryKey: [...canteenSalesKeys.all, 'student-options', search] as const,
    queryFn: () => canteenSalesApi.studentSearch(search),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useStaffOptions(search: string, enabled = true) {
  return useQuery({
    queryKey: [...canteenSalesKeys.all, 'staff-options', search] as const,
    queryFn: () => canteenSalesApi.staffSearch(search),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useSalesMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { silent: true },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: canteenSalesKeys.all })
    },
  })
}
