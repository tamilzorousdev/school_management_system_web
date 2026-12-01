import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Combobox } from '@/components/common/combobox'
import { FormField } from '@/components/common/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { MEAL_SLOTS } from '../api-sales'
import { DIET_OPTIONS, MEAL_SLOT } from '../labels-sales'
import type { DinerFieldValues } from './diners-form'

export function DinerFields({
  control,
  register,
  errors,
  idPrefix,
}: {
  control: Control<DinerFieldValues>
  register: UseFormRegister<DinerFieldValues>
  errors: FieldErrors<DinerFieldValues>
  idPrefix: string
}) {
  return (
    <div className='grid gap-4 sm:grid-cols-2'>
      <FormField id={`${idPrefix}-diet`} label='Diet' error={errors.diet?.message}>
        <Controller
          control={control}
          name='diet'
          render={({ field }) => (
            <Combobox
              id={`${idPrefix}-diet`}
              label='Diet'
              value={field.value}
              options={DIET_OPTIONS}
              placeholder='Choose diet'
              highlightSelected={false}
              className='sm:w-full'
              onChange={(value) => field.onChange(value ?? 'veg')}
            />
          )}
        />
      </FormField>
      <FormField
        id={`${idPrefix}-limit`}
        label='Daily spending limit'
        error={errors.daily_limit?.message}
        hint='Leave empty to use the canteen default'
      >
        <Input
          id={`${idPrefix}-limit`}
          inputMode='decimal'
          placeholder='150'
          aria-invalid={Boolean(errors.daily_limit) || undefined}
          {...register('daily_limit')}
        />
      </FormField>
      <FormField
        id={`${idPrefix}-slots`}
        label='Meal slots'
        error={errors.slots?.message}
        hint='None selected means every slot'
        className='sm:col-span-2'
      >
        <Controller
          control={control}
          name='slots'
          render={({ field }) => (
            <div
              id={`${idPrefix}-slots`}
              role='group'
              aria-label='Meal slots'
              className='flex flex-wrap gap-2'
            >
              {MEAL_SLOTS.map((slot) => {
                const on = field.value.includes(slot)
                return (
                  <button
                    key={slot}
                    type='button'
                    aria-pressed={on}
                    onClick={() =>
                      field.onChange(
                        on ? field.value.filter((item) => item !== slot) : [...field.value, slot]
                      )
                    }
                    className={cn(
                      'h-8 rounded-full border px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40',
                      on
                        ? 'border-primary/50 bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-muted'
                    )}
                  >
                    {MEAL_SLOT[slot]}
                  </button>
                )
              })}
            </div>
          )}
        />
      </FormField>
      <FormField
        id={`${idPrefix}-allergies`}
        label='Allergies'
        error={errors.allergies?.message}
        hint='Orders with a matching item show a warning'
        className='sm:col-span-2'
      >
        <Input id={`${idPrefix}-allergies`} placeholder='peanut, milk' {...register('allergies')} />
      </FormField>
      <FormField
        id={`${idPrefix}-notes`}
        label='Notes'
        error={errors.notes?.message}
        className='sm:col-span-2'
      >
        <Textarea id={`${idPrefix}-notes`} rows={2} {...register('notes')} />
      </FormField>
    </div>
  )
}
