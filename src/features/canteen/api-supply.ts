import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Paginated } from '@/lib/api/client'
import { can, useMe } from '@/features/auth/api'

export const SUPPLY_BASE = '/admin/canteen'

export const STOCK_UNITS = ['kg', 'g', 'l', 'ml', 'pcs', 'pack'] as const
export type StockUnit = (typeof STOCK_UNITS)[number]
export const STOCK_MOVEMENT_KINDS = [
  'purchase',
  'issue',
  'wastage',
  'adjustment',
  'return',
] as const
export type StockMovementKind = (typeof STOCK_MOVEMENT_KINDS)[number]
export const PURCHASE_STATUSES = ['draft', 'ordered', 'partial', 'received', 'cancelled'] as const
export type PurchaseStatus = (typeof PURCHASE_STATUSES)[number]
export const BATCH_STATUSES = ['planned', 'cooking', 'done', 'cancelled'] as const
export type BatchStatus = (typeof BATCH_STATUSES)[number]
export const TABLE_STATUSES = ['free', 'occupied', 'reserved', 'cleaning'] as const
export type TableStatus = (typeof TABLE_STATUSES)[number]
export const BOOKING_STATUSES = ['reserved', 'seated', 'completed', 'cancelled'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]
export const WASTE_REASONS = [
  'leftover',
  'expired',
  'spoiled',
  'preparation_error',
  'returned',
] as const
export type WasteReason = (typeof WASTE_REASONS)[number]
export const MEAL_SLOTS = ['breakfast', 'lunch', 'snacks', 'dinner'] as const
export type MealSlot = (typeof MEAL_SLOTS)[number]
export const STOCK_STATES = ['out', 'low', 'ok'] as const
export type StockState = (typeof STOCK_STATES)[number]
export const ADJUST_KINDS = ['adjustment', 'return', 'issue'] as const
export type AdjustKind = (typeof ADJUST_KINDS)[number]

export interface SupplyListParams {
  page?: number
  limit?: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
}

export interface SupplierRef {
  id: number
  name: string
}

export interface StockItem {
  id: number
  name: string
  code: string | null
  unit: StockUnit
  quantity_on_hand: number
  reorder_level: number
  cost_per_unit: number
  stock_value: number
  expiry_date: string | null
  days_to_expiry: number | null
  status: StockState
  supplier: SupplierRef | null
  active: boolean
  created_at: string
}

export interface StockMovement {
  id: number
  stock_item_id: number
  kind: StockMovementKind
  quantity: number
  balance_after: number
  unit_cost: number | null
  reference_type: string | null
  reference_id: number | null
  note: string | null
  created_by: number | null
  created_at: string
}

export interface StockInsights {
  total_items: number
  out_of_stock: number
  low_stock: number
  expiring_soon: number
  stock_value: number
}

export interface StockItemInput {
  name: string
  code?: string | null
  unit: StockUnit
  reorder_level?: number
  cost_per_unit?: number
  opening_quantity?: number
  expiry_date?: string | null
  supplier_id?: number | null
  active?: boolean
}

export interface StockAdjustInput {
  kind: AdjustKind
  quantity: number
  note?: string | null
}

export interface StockItemParams extends SupplyListParams {
  status?: StockState
  expiring_within_days?: number
  supplier_id?: number
  active?: boolean
}

export interface StockMovementParams extends SupplyListParams {
  kind?: StockMovementKind
}

export interface Supplier {
  id: number
  name: string
  contact_person: string | null
  mobile: string | null
  email: string | null
  address: string | null
  gstin: string | null
  supplies: string | null
  active: boolean
  created_at: string
}

export interface SupplierInput {
  name: string
  contact_person?: string | null
  mobile: string
  email?: string | null
  address?: string | null
  gstin?: string | null
  supplies?: string | null
  active?: boolean
}

export interface SupplierParams extends SupplyListParams {
  active?: boolean
}

export interface PurchaseLine {
  id: number
  stock_item_id: number
  stock_item_name: string
  unit: StockUnit
  quantity: number
  unit_cost: number
  received_quantity: number
  line_total: number
}

export interface Purchase {
  id: number
  po_no: string
  supplier: SupplierRef
  order_date: string
  expected_date: string | null
  status: PurchaseStatus
  total_amount: number
  note: string | null
  received_at: string | null
  line_count: number
  lines: PurchaseLine[]
  created_at: string
}

export interface PurchaseLineInput {
  stock_item_id: number
  quantity: number
  unit_cost: number
}

export interface PurchaseInput {
  supplier_id: number
  order_date?: string
  expected_date?: string
  note?: string | null
  lines: PurchaseLineInput[]
}

export interface ReceiveInput {
  lines: { line_id: number; quantity: number }[]
}

export interface PurchaseParams extends SupplyListParams {
  status?: PurchaseStatus
  supplier_id?: number
  from?: string
  to?: string
}

export interface PurchaseInsights {
  draft: number
  ordered: number
  partial: number
  received: number
  open_orders: number
  month_total: number
  overdue: number
}

export interface KitchenQueueItem {
  food_item_id: number
  name: string
  total_quantity: number
  order_count: number
  tokens: string[]
  prep_minutes: number
}

export interface KitchenQueue {
  date: string
  open_orders: number
  items: KitchenQueueItem[]
}

export interface KitchenPlanRow {
  slot: MealSlot
  food_item_id: number
  name: string
  quantity_limit: number | null
  sold_quantity: number
  planned_quantity: number
  suggested_quantity: number
}

export interface KitchenCook {
  id: number
  name: string
}

export interface KitchenBatch {
  id: number
  batch_date: string
  slot: MealSlot
  food_item_id: number
  food_item_name: string
  planned_quantity: number
  prepared_quantity: number
  status: BatchStatus
  cook: KitchenCook | null
  started_at: string | null
  completed_at: string | null
  note: string | null
}

export interface KitchenBatchInput {
  batch_date: string
  slot: MealSlot
  food_item_id: number
  planned_quantity: number
  cook_id?: number | null
  note?: string | null
}

export interface KitchenBatchUpdate {
  planned_quantity?: number
  cook_id?: number | null
  note?: string | null
}

export interface KitchenBatchParams extends SupplyListParams {
  date?: string
  slot?: MealSlot
  status?: BatchStatus
}

export interface KitchenInsights {
  date: string
  batches: number
  planned: number
  cooking: number
  done: number
  planned_portions: number
  prepared_portions: number
  open_orders: number
}

export interface CanteenTable {
  id: number
  name: string
  area: string | null
  seats: number
  status: TableStatus
  active: boolean
}

export interface TableInput {
  name: string
  area?: string | null
  seats: number
  active?: boolean
}

export interface TableParams extends SupplyListParams {
  status?: TableStatus
  area?: string
  active?: boolean
}

export interface TableBooking {
  id: number
  table_id: number
  table_name: string
  booking_date: string
  slot: MealSlot
  party_size: number
  diner_id: number | null
  guest_name: string | null
  status: BookingStatus
  seated_at: string | null
  released_at: string | null
}

export interface TableLayoutRow extends CanteenTable {
  booking: TableBooking | null
}

export interface BookingInput {
  table_id: number
  booking_date: string
  slot: MealSlot
  party_size: number
  diner_id?: number | null
  guest_name?: string | null
}

export interface BookingParams extends SupplyListParams {
  date?: string
  slot?: MealSlot
  status?: BookingStatus
  table_id?: number
}

export interface TablesInsights {
  total_tables: number
  total_seats: number
  occupied_seats: number
  free_seats: number
  occupied_tables: number
  free_tables: number
  reserved_today: number
}

export interface WasteEntry {
  id: number
  waste_date: string
  food_item_id: number | null
  stock_item_id: number | null
  item_name: string
  quantity: number
  unit: StockUnit
  reason: WasteReason
  cost: number
  note: string | null
  created_at: string
}

export interface WasteInput {
  waste_date: string
  food_item_id?: number | null
  stock_item_id?: number | null
  item_name?: string | null
  quantity: number
  unit: StockUnit
  reason: WasteReason
  cost?: number
  note?: string | null
}

export interface WasteParams extends SupplyListParams {
  from?: string
  to?: string
  reason?: WasteReason
  food_item_id?: number
  stock_item_id?: number
}

export interface WasteSummary {
  from: string
  to: string
  entries: number
  total_cost: number
  by_reason: { reason: WasteReason; entries: number; cost: number }[]
  by_day: { date: string; entries: number; cost: number }[]
  top_items: { item_name: string; quantity: number; cost: number }[]
}

export interface CanteenFoodItemRef {
  id: number
  name: string
}

export interface CanteenCookRef {
  id: number
  name: string
  role: string
  status: string
}

export const supplyKeys = {
  all: ['canteen-supply'] as const,
  stockList: (p: StockItemParams) => [...supplyKeys.all, 'stock', 'list', p] as const,
  stockInsights: () => [...supplyKeys.all, 'stock', 'insights'] as const,
  movements: (id: number, p: StockMovementParams) =>
    [...supplyKeys.all, 'stock', id, 'movements', p] as const,
  supplierList: (p: SupplierParams) => [...supplyKeys.all, 'suppliers', p] as const,
  purchaseList: (p: PurchaseParams) => [...supplyKeys.all, 'purchases', 'list', p] as const,
  purchaseInsights: () => [...supplyKeys.all, 'purchases', 'insights'] as const,
  purchase: (id: number) => [...supplyKeys.all, 'purchases', id] as const,
  queue: (date?: string) => [...supplyKeys.all, 'kitchen', 'queue', date] as const,
  plan: (date?: string, slot?: MealSlot) =>
    [...supplyKeys.all, 'kitchen', 'plan', date, slot] as const,
  batchList: (p: KitchenBatchParams) => [...supplyKeys.all, 'kitchen', 'batches', p] as const,
  kitchenInsights: (date?: string) => [...supplyKeys.all, 'kitchen', 'insights', date] as const,
  layout: (date?: string, slot?: MealSlot) =>
    [...supplyKeys.all, 'tables', 'layout', date, slot] as const,
  tableInsights: () => [...supplyKeys.all, 'tables', 'insights'] as const,
  bookingList: (p: BookingParams) => [...supplyKeys.all, 'tables', 'bookings', p] as const,
  wasteList: (p: WasteParams) => [...supplyKeys.all, 'waste', 'list', p] as const,
  wasteSummary: (from?: string, to?: string) =>
    [...supplyKeys.all, 'waste', 'summary', from, to] as const,
  foodItems: () => [...supplyKeys.all, 'lookup', 'items'] as const,
  cooks: () => [...supplyKeys.all, 'lookup', 'cooks'] as const,
}

export const canteenSupplyApi = {
  stockItems: (p: StockItemParams) =>
    api.get<Paginated<StockItem>>(`${SUPPLY_BASE}/stock`, { ...p }),
  stockInsights: () => api.get<StockInsights>(`${SUPPLY_BASE}/stock/insights`),
  createStockItem: (body: StockItemInput) => api.post<StockItem>(`${SUPPLY_BASE}/stock`, body),
  updateStockItem: (id: number, body: Partial<StockItemInput>) =>
    api.patch<StockItem>(`${SUPPLY_BASE}/stock/${id}`, body),
  deleteStockItem: (id: number) => api.delete<void>(`${SUPPLY_BASE}/stock/${id}`),
  adjustStock: (id: number, body: StockAdjustInput) =>
    api.post<StockMovement>(`${SUPPLY_BASE}/stock/${id}/adjust`, body),
  movements: (id: number, p: StockMovementParams) =>
    api.get<Paginated<StockMovement>>(`${SUPPLY_BASE}/stock/${id}/movements`, { ...p }),

  suppliers: (p: SupplierParams) =>
    api.get<Paginated<Supplier>>(`${SUPPLY_BASE}/suppliers`, { ...p }),
  createSupplier: (body: SupplierInput) => api.post<Supplier>(`${SUPPLY_BASE}/suppliers`, body),
  updateSupplier: (id: number, body: Partial<SupplierInput>) =>
    api.patch<Supplier>(`${SUPPLY_BASE}/suppliers/${id}`, body),
  deleteSupplier: (id: number) => api.delete<void>(`${SUPPLY_BASE}/suppliers/${id}`),

  purchases: (p: PurchaseParams) =>
    api.get<Paginated<Purchase>>(`${SUPPLY_BASE}/purchases`, { ...p }),
  purchaseInsights: () => api.get<PurchaseInsights>(`${SUPPLY_BASE}/purchases/insights`),
  purchase: (id: number) => api.get<Purchase>(`${SUPPLY_BASE}/purchases/${id}`),
  createPurchase: (body: PurchaseInput) => api.post<Purchase>(`${SUPPLY_BASE}/purchases`, body),
  placePurchase: (id: number) => api.post<Purchase>(`${SUPPLY_BASE}/purchases/${id}/order`),
  receivePurchase: (id: number, body: ReceiveInput) =>
    api.post<Purchase>(`${SUPPLY_BASE}/purchases/${id}/receive`, body),
  cancelPurchase: (id: number) => api.post<Purchase>(`${SUPPLY_BASE}/purchases/${id}/cancel`),

  queue: (date?: string) => api.get<KitchenQueue>(`${SUPPLY_BASE}/kitchen/queue`, { date }),
  plan: (date?: string, slot?: MealSlot) =>
    api.get<KitchenPlanRow[]>(`${SUPPLY_BASE}/kitchen/plan`, { date, slot }),
  batches: (p: KitchenBatchParams) =>
    api.get<Paginated<KitchenBatch>>(`${SUPPLY_BASE}/kitchen/batches`, { ...p }),
  kitchenInsights: (date?: string) =>
    api.get<KitchenInsights>(`${SUPPLY_BASE}/kitchen/insights`, { date }),
  createBatch: (body: KitchenBatchInput) =>
    api.post<KitchenBatch>(`${SUPPLY_BASE}/kitchen/batches`, body),
  updateBatch: (id: number, body: KitchenBatchUpdate) =>
    api.patch<KitchenBatch>(`${SUPPLY_BASE}/kitchen/batches/${id}`, body),
  startBatch: (id: number) => api.post<KitchenBatch>(`${SUPPLY_BASE}/kitchen/batches/${id}/start`),
  completeBatch: (id: number, prepared_quantity: number) =>
    api.post<KitchenBatch>(`${SUPPLY_BASE}/kitchen/batches/${id}/complete`, { prepared_quantity }),
  cancelBatch: (id: number) =>
    api.post<KitchenBatch>(`${SUPPLY_BASE}/kitchen/batches/${id}/cancel`),

  layout: (date?: string, slot?: MealSlot) =>
    api.get<TableLayoutRow[]>(`${SUPPLY_BASE}/tables/layout`, { date, slot }),
  tableInsights: () => api.get<TablesInsights>(`${SUPPLY_BASE}/tables/insights`),
  tables: (p: TableParams) => api.get<Paginated<CanteenTable>>(`${SUPPLY_BASE}/tables`, { ...p }),
  createTable: (body: TableInput) => api.post<CanteenTable>(`${SUPPLY_BASE}/tables`, body),
  updateTable: (id: number, body: Partial<TableInput>) =>
    api.patch<CanteenTable>(`${SUPPLY_BASE}/tables/${id}`, body),
  setTableStatus: (id: number, status: TableStatus) =>
    api.patch<CanteenTable>(`${SUPPLY_BASE}/tables/${id}/status`, { status }),
  deleteTable: (id: number) => api.delete<void>(`${SUPPLY_BASE}/tables/${id}`),
  bookings: (p: BookingParams) =>
    api.get<Paginated<TableBooking>>(`${SUPPLY_BASE}/tables/bookings`, { ...p }),
  book: (body: BookingInput) => api.post<TableBooking>(`${SUPPLY_BASE}/tables/bookings`, body),
  seat: (id: number) => api.post<TableBooking>(`${SUPPLY_BASE}/tables/bookings/${id}/seat`),
  release: (id: number, needs_cleaning?: boolean) =>
    api.post<TableBooking>(`${SUPPLY_BASE}/tables/bookings/${id}/release`, { needs_cleaning }),
  cancelBooking: (id: number) =>
    api.post<TableBooking>(`${SUPPLY_BASE}/tables/bookings/${id}/cancel`),

  waste: (p: WasteParams) => api.get<Paginated<WasteEntry>>(`${SUPPLY_BASE}/waste`, { ...p }),
  wasteSummary: (from?: string, to?: string) =>
    api.get<WasteSummary>(`${SUPPLY_BASE}/waste/summary`, { from, to }),
  createWaste: (body: WasteInput) => api.post<WasteEntry>(`${SUPPLY_BASE}/waste`, body),
  deleteWaste: (id: number) => api.delete<void>(`${SUPPLY_BASE}/waste/${id}`),

  foodItems: () =>
    api.get<Paginated<CanteenFoodItemRef>>(`${SUPPLY_BASE}/items`, { limit: 100, active: true }),
  cooks: () =>
    api.get<Paginated<CanteenCookRef>>(`${SUPPLY_BASE}/staff`, {
      limit: 100,
      role: 'cook',
      status: 'active',
    }),
}

export function useSupplyAccess() {
  const me = useMe().data
  return {
    ready: Boolean(me),
    view: can(me, 'canteen.view'),
    stock: can(me, 'canteen.stock'),
    order: can(me, 'canteen.order'),
    manage: can(me, 'canteen.manage'),
  }
}

export type SupplyAccess = ReturnType<typeof useSupplyAccess>

export function useSupplyMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { silent: true },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: supplyKeys.all })
    },
  })
}

export function useStockItems(p: StockItemParams, enabled = true) {
  return useQuery({
    queryKey: supplyKeys.stockList(p),
    queryFn: () => canteenSupplyApi.stockItems(p),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useStockInsights() {
  return useQuery({ queryKey: supplyKeys.stockInsights(), queryFn: canteenSupplyApi.stockInsights })
}

export function useStockMovements(id: number | null, p: StockMovementParams) {
  return useQuery({
    queryKey: supplyKeys.movements(id ?? 0, p),
    queryFn: () => canteenSupplyApi.movements(id!, p),
    placeholderData: keepPreviousData,
    enabled: Boolean(id),
  })
}

export function useSuppliers(p: SupplierParams, enabled = true) {
  return useQuery({
    queryKey: supplyKeys.supplierList(p),
    queryFn: () => canteenSupplyApi.suppliers(p),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function usePurchases(p: PurchaseParams) {
  return useQuery({
    queryKey: supplyKeys.purchaseList(p),
    queryFn: () => canteenSupplyApi.purchases(p),
    placeholderData: keepPreviousData,
  })
}

export function usePurchaseInsights() {
  return useQuery({
    queryKey: supplyKeys.purchaseInsights(),
    queryFn: canteenSupplyApi.purchaseInsights,
  })
}

export function usePurchase(id: number | null) {
  return useQuery({
    queryKey: supplyKeys.purchase(id ?? 0),
    queryFn: () => canteenSupplyApi.purchase(id!),
    enabled: Boolean(id),
  })
}

export function useKitchenQueue(date?: string) {
  return useQuery({
    queryKey: supplyKeys.queue(date),
    queryFn: () => canteenSupplyApi.queue(date),
    refetchInterval: 20_000,
  })
}

export function useKitchenPlan(date?: string, slot?: MealSlot) {
  return useQuery({
    queryKey: supplyKeys.plan(date, slot),
    queryFn: () => canteenSupplyApi.plan(date, slot),
  })
}

export function useKitchenBatches(p: KitchenBatchParams) {
  return useQuery({
    queryKey: supplyKeys.batchList(p),
    queryFn: () => canteenSupplyApi.batches(p),
    placeholderData: keepPreviousData,
  })
}

export function useKitchenInsights(date?: string) {
  return useQuery({
    queryKey: supplyKeys.kitchenInsights(date),
    queryFn: () => canteenSupplyApi.kitchenInsights(date),
  })
}

export function useTableLayout(date?: string, slot?: MealSlot) {
  return useQuery({
    queryKey: supplyKeys.layout(date, slot),
    queryFn: () => canteenSupplyApi.layout(date, slot),
    placeholderData: keepPreviousData,
  })
}

export function useTablesInsights() {
  return useQuery({ queryKey: supplyKeys.tableInsights(), queryFn: canteenSupplyApi.tableInsights })
}

export function useWaste(p: WasteParams) {
  return useQuery({
    queryKey: supplyKeys.wasteList(p),
    queryFn: () => canteenSupplyApi.waste(p),
    placeholderData: keepPreviousData,
  })
}

export function useWasteSummary(from?: string, to?: string) {
  return useQuery({
    queryKey: supplyKeys.wasteSummary(from, to),
    queryFn: () => canteenSupplyApi.wasteSummary(from, to),
  })
}

export function useCanteenFoodItems(enabled = true) {
  return useQuery({
    queryKey: supplyKeys.foodItems(),
    queryFn: canteenSupplyApi.foodItems,
    staleTime: 60_000,
    enabled,
  })
}

export function useCanteenCooks(enabled = true) {
  return useQuery({
    queryKey: supplyKeys.cooks(),
    queryFn: canteenSupplyApi.cooks,
    staleTime: 60_000,
    enabled,
  })
}

export function useTables(p: TableParams, enabled = true) {
  return useQuery({
    queryKey: [...supplyKeys.all, 'tables', 'list', p] as const,
    queryFn: () => canteenSupplyApi.tables(p),
    placeholderData: keepPreviousData,
    enabled,
  })
}
