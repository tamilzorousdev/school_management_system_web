import type { MealKind, MealSlot } from './api-menu'

export const SLOT_LABEL: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  snacks: 'Snacks',
  dinner: 'Dinner',
}

export const KIND_LABEL: Record<MealKind, string> = {
  meal: 'Meal',
  combo: 'Combo',
}

export const MENU_DATE_PAST_CODE = 'MENU_DATE_PAST'
export const CATEGORY_IN_USE_CODE = 'CATEGORY_IN_USE'

export const PAST_MENU_MESSAGE = 'Past menus cannot be changed'

export const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export const optionList = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }))

export const todayIso = () => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export const addDays = (iso: string, days: number) => {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export const weekdayShort = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' })

export const dayMonth = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  })

export const formatDayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

export const weekStart = (iso: string) => {
  const day = new Date(`${iso}T00:00:00Z`).getUTCDay()
  return addDays(iso, day === 0 ? -6 : 1 - day)
}

export const textOrNull = (value: string | undefined) => {
  const text = (value ?? '').trim()
  return text ? text : null
}

export const numberOrNull = (value: string | undefined) => {
  const text = (value ?? '').trim()
  return text ? Number(text) : null
}

export const optionalNumber = (value: string, min: number, max: number, integer = false) => {
  const text = value.trim()
  if (!text) return true
  const number = Number(text)
  if (!Number.isFinite(number) || number < min || number > max) return false
  return integer ? Number.isInteger(number) : true
}
