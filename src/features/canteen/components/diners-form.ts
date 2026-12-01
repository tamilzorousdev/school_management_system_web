import { z } from 'zod'
import { DIETS, MEAL_SLOTS, type Diner, type DinerInput, type DinerUpdate } from '../api-sales'
import { MAX_MONEY, slotsToList } from '../labels-sales'

export const dinerFieldsShape = {
  diet: z.enum(DIETS),
  allergies: z.string().trim().max(300, 'Use at most 300 characters'),
  slots: z.array(z.enum(MEAL_SLOTS)),
  daily_limit: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d+(\.\d{1,2})?$/.test(value), 'Use at most 2 decimals')
    .refine((value) => Number(value || 0) <= MAX_MONEY, 'The limit is too large'),
  notes: z.string().trim().max(300, 'Use at most 300 characters'),
}

export const dinerFieldsSchema = z.object(dinerFieldsShape)

export type DinerFieldValues = z.infer<typeof dinerFieldsSchema>

export const DINER_FIELD_NAMES = Object.keys(dinerFieldsShape) as (keyof DinerFieldValues)[]

export function dinerFieldDefaults(diner?: Diner | null): DinerFieldValues {
  return {
    diet: diner?.diet ?? 'veg',
    allergies: diner?.allergies ?? '',
    slots: slotsToList(diner?.meal_slots ?? null) as DinerFieldValues['slots'],
    daily_limit: diner?.daily_limit != null ? String(diner.daily_limit) : '',
    notes: diner?.notes ?? '',
  }
}

export function toDinerUpdate(values: DinerFieldValues): DinerUpdate {
  return {
    diet: values.diet,
    allergies: values.allergies || null,
    meal_slots: values.slots.length ? values.slots.join(',') : null,
    daily_limit: values.daily_limit ? Number(values.daily_limit) : null,
    notes: values.notes || null,
  }
}

export function toDinerInput(
  values: DinerFieldValues,
  person: Pick<DinerInput, 'person_type' | 'student_id' | 'staff_id'>
): DinerInput {
  return {
    ...person,
    diet: values.diet,
    allergies: values.allergies || undefined,
    meal_slots: values.slots.length ? values.slots.join(',') : undefined,
    daily_limit: values.daily_limit ? Number(values.daily_limit) : undefined,
    notes: values.notes || undefined,
  }
}
