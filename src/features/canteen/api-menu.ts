import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { can, useMe } from '@/features/auth/api'
import { api, type Paginated } from '@/lib/api/client'

const BASE = '/admin/canteen'

export const MEAL_SLOTS = ['breakfast', 'lunch', 'snacks', 'dinner'] as const
export type MealSlot = (typeof MEAL_SLOTS)[number]
export const MEAL_KINDS = ['meal', 'combo'] as const
export type MealKind = (typeof MEAL_KINDS)[number]
export type DailyEntryKind = 'item' | 'meal'

export interface CanteenSettings {
  opens_at: string
  closes_at: string
  accepts_orders: boolean
  wallet_enabled: boolean
  allow_negative_balance: boolean
  allow_walk_in: boolean
  low_balance_limit: number
  default_daily_limit: number | null
  order_cutoff_minutes: number
  token_prefix: string
  tax_percent: number
  receipt_footer: string | null
}

export type CanteenSettingsInput = Partial<CanteenSettings>

export interface Counter {
  id: number
  name: string
  description: string | null
  active: boolean
}

export interface CounterInput {
  name?: string
  description?: string | null
  active?: boolean
}

export interface CounterParams {
  page?: number
  limit?: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  active?: boolean
}

export interface FoodCategory {
  id: number
  name: string
  description: string | null
  sort_order: number
  active: boolean
  item_count: number
}

export interface FoodCategoryInput {
  name?: string
  description?: string | null
  sort_order?: number
  active?: boolean
}

export interface FoodCategoryParams {
  page?: number
  limit?: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  active?: boolean
}

export interface FoodItem {
  id: number
  category_id: number
  category_name: string
  name: string
  code: string | null
  description: string | null
  price: number
  is_veg: boolean
  prep_minutes: number
  calories: number | null
  allergens: string | null
  available: boolean
  active: boolean
}

export interface FoodItemInput {
  category_id?: number
  name?: string
  code?: string | null
  description?: string | null
  price?: number
  is_veg?: boolean
  prep_minutes?: number
  calories?: number | null
  allergens?: string | null
  available?: boolean
  active?: boolean
}

export interface FoodItemParams {
  page?: number
  limit?: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  category_id?: number
  is_veg?: boolean
  available?: boolean
  active?: boolean
}

export interface FoodItemInsights {
  total: number
  active: number
  veg: number
  non_veg: number
  unavailable: number
}

export interface RecipeLine {
  stock_item_id: number
  stock_item_name: string
  unit: string
  quantity: number
}

export interface RecipeLineInput {
  stock_item_id: number
  quantity: number
}

export interface MealItem {
  food_item_id: number
  name: string
  price: number
  quantity: number
}

export interface Meal {
  id: number
  name: string
  code: string | null
  kind: MealKind
  description: string | null
  price: number
  active: boolean
  items: MealItem[]
  item_total: number
  saving: number
}

export interface MealItemInput {
  food_item_id: number
  quantity: number
}

export interface MealInput {
  name?: string
  code?: string | null
  kind?: MealKind
  description?: string | null
  price?: number
  active?: boolean
  items?: MealItemInput[]
}

export interface MealParams {
  page?: number
  limit?: number
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  kind?: MealKind
  active?: boolean
}

export interface DailyMenuEntry {
  id: number
  menu_date: string
  slot: MealSlot
  kind: DailyEntryKind
  food_item_id: number | null
  meal_id: number | null
  name: string
  is_veg: boolean | null
  base_price: number
  price: number | null
  effective_price: number
  quantity_limit: number | null
  sold_quantity: number
  remaining: number | null
  active: boolean
}

export interface DailyMenuSlot {
  slot: MealSlot
  entries: DailyMenuEntry[]
}

export interface DailyMenuDay {
  date: string
  slots: DailyMenuSlot[]
}

export interface DailyMenuEntryInput {
  food_item_id?: number | null
  meal_id?: number | null
  price?: number | null
  quantity_limit?: number | null
  active?: boolean
}

export interface DailyMenuInput {
  date: string
  slot: MealSlot
  entries: DailyMenuEntryInput[]
}

export interface DailyMenuCopyInput {
  from_date: string
  to_date: string
  slot?: MealSlot
}

export interface StockOption {
  id: number
  name: string
  unit: string
  active: boolean
}

export const canteenMenuKeys = {
  all: ['canteen', 'menu'] as const,
  settings: () => [...canteenMenuKeys.all, 'settings'] as const,
  counters: (p: CounterParams) => [...canteenMenuKeys.all, 'counters', p] as const,
  categories: (p: FoodCategoryParams) => [...canteenMenuKeys.all, 'categories', p] as const,
  items: (p: FoodItemParams) => [...canteenMenuKeys.all, 'items', p] as const,
  itemInsights: () => [...canteenMenuKeys.all, 'item-insights'] as const,
  recipe: (id: number) => [...canteenMenuKeys.all, 'recipe', id] as const,
  meals: (p: MealParams) => [...canteenMenuKeys.all, 'meals', p] as const,
  day: (date: string, slot?: MealSlot) => [...canteenMenuKeys.all, 'day', date, slot] as const,
  week: (from?: string) => [...canteenMenuKeys.all, 'week', from] as const,
  stockOptions: () => [...canteenMenuKeys.all, 'stock-options'] as const,
}

export const canteenMenuApi = {
  settings: () => api.get<CanteenSettings>(`${BASE}/settings`),
  saveSettings: (input: CanteenSettingsInput) =>
    api.put<CanteenSettings>(`${BASE}/settings`, input),

  counters: (p: CounterParams) => api.get<Paginated<Counter>>(`${BASE}/counters`, { ...p }),
  createCounter: (input: CounterInput) => api.post<Counter>(`${BASE}/counters`, input),
  updateCounter: (id: number, input: CounterInput) =>
    api.patch<Counter>(`${BASE}/counters/${id}`, input),
  deleteCounter: (id: number) => api.delete<null>(`${BASE}/counters/${id}`),

  categories: (p: FoodCategoryParams) =>
    api.get<Paginated<FoodCategory>>(`${BASE}/categories`, { ...p }),
  createCategory: (input: FoodCategoryInput) => api.post<FoodCategory>(`${BASE}/categories`, input),
  updateCategory: (id: number, input: FoodCategoryInput) =>
    api.patch<FoodCategory>(`${BASE}/categories/${id}`, input),
  deleteCategory: (id: number) => api.delete<null>(`${BASE}/categories/${id}`),

  items: (p: FoodItemParams) => api.get<Paginated<FoodItem>>(`${BASE}/items`, { ...p }),
  itemInsights: () => api.get<FoodItemInsights>(`${BASE}/items/insights`),
  createItem: (input: FoodItemInput) => api.post<FoodItem>(`${BASE}/items`, input),
  updateItem: (id: number, input: FoodItemInput) =>
    api.patch<FoodItem>(`${BASE}/items/${id}`, input),
  setAvailability: (id: number, available: boolean) =>
    api.patch<FoodItem>(`${BASE}/items/${id}/availability`, { available }),
  deleteItem: (id: number) => api.delete<null>(`${BASE}/items/${id}`),
  recipe: (id: number) => api.get<RecipeLine[]>(`${BASE}/items/${id}/recipe`),
  saveRecipe: (id: number, lines: RecipeLineInput[]) =>
    api.put<RecipeLine[]>(`${BASE}/items/${id}/recipe`, { lines }),

  meals: (p: MealParams) => api.get<Paginated<Meal>>(`${BASE}/meals`, { ...p }),
  createMeal: (input: MealInput) => api.post<Meal>(`${BASE}/meals`, input),
  updateMeal: (id: number, input: MealInput) => api.patch<Meal>(`${BASE}/meals/${id}`, input),
  deleteMeal: (id: number) => api.delete<null>(`${BASE}/meals/${id}`),

  day: (date: string, slot?: MealSlot) =>
    api.get<DailyMenuDay>(`${BASE}/daily-menu`, { date, slot }),
  week: (from?: string) => api.get<DailyMenuDay[]>(`${BASE}/daily-menu/week`, { from }),
  saveDay: (input: DailyMenuInput) => api.put<DailyMenuDay>(`${BASE}/daily-menu`, input),
  copyDay: (input: DailyMenuCopyInput) => api.post<DailyMenuDay>(`${BASE}/daily-menu/copy`, input),

  stockOptions: () => api.get<Paginated<StockOption>>(`${BASE}/stock`, { limit: 100 }),
}

export function useCanteenMenuAccess() {
  const me = useMe().data
  return { view: can(me, 'canteen.view'), manage: can(me, 'canteen.manage') }
}

export function useCanteenMenuMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { silent: true },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: canteenMenuKeys.all })
    },
  })
}

export function useCanteenSettings() {
  return useQuery({ queryKey: canteenMenuKeys.settings(), queryFn: canteenMenuApi.settings })
}

export function useCounters(p: CounterParams) {
  return useQuery({
    queryKey: canteenMenuKeys.counters(p),
    queryFn: () => canteenMenuApi.counters(p),
    placeholderData: keepPreviousData,
  })
}

export function useFoodCategories(p: FoodCategoryParams) {
  return useQuery({
    queryKey: canteenMenuKeys.categories(p),
    queryFn: () => canteenMenuApi.categories(p),
    placeholderData: keepPreviousData,
  })
}

export function useFoodItems(p: FoodItemParams) {
  return useQuery({
    queryKey: canteenMenuKeys.items(p),
    queryFn: () => canteenMenuApi.items(p),
    placeholderData: keepPreviousData,
  })
}

export function useFoodItemInsights() {
  return useQuery({
    queryKey: canteenMenuKeys.itemInsights(),
    queryFn: canteenMenuApi.itemInsights,
  })
}

export function useRecipe(id: number | undefined) {
  return useQuery({
    queryKey: canteenMenuKeys.recipe(id ?? 0),
    queryFn: () => canteenMenuApi.recipe(id ?? 0),
    enabled: id !== undefined,
  })
}

export function useMeals(p: MealParams) {
  return useQuery({
    queryKey: canteenMenuKeys.meals(p),
    queryFn: () => canteenMenuApi.meals(p),
    placeholderData: keepPreviousData,
  })
}

export function useDailyMenuDay(date: string, slot?: MealSlot) {
  return useQuery({
    queryKey: canteenMenuKeys.day(date, slot),
    queryFn: () => canteenMenuApi.day(date, slot),
  })
}

export function useDailyMenuWeek(from?: string) {
  return useQuery({
    queryKey: canteenMenuKeys.week(from),
    queryFn: () => canteenMenuApi.week(from),
  })
}

export function useStockOptions() {
  return useQuery({
    queryKey: canteenMenuKeys.stockOptions(),
    queryFn: canteenMenuApi.stockOptions,
    staleTime: 60_000,
  })
}

export function useCategoryOptions() {
  return useFoodCategories({ limit: 100, active: true, sort: 'sort_order' })
}

export function useItemOptions() {
  return useFoodItems({ limit: 100, active: true, sort: 'name' })
}

export function useMealOptions() {
  return useMeals({ limit: 100, active: true, sort: 'name' })
}
