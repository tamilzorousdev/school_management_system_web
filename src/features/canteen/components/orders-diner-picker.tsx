import { useState } from 'react'
import { Combobox, type ComboboxOption } from '@/components/common/combobox'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { useDiners, type Diner } from '../api-sales'
import { dinerOption } from '../labels-sales'

interface DinerPickerProps {
  id: string
  label?: string
  value?: string
  invalid?: boolean
  initial?: ComboboxOption | null
  onChange: (value: string | undefined, diner?: Diner) => void
}

export function DinerPicker({
  id,
  label = 'Diner',
  value,
  invalid,
  initial,
  onChange,
}: DinerPickerProps) {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<ComboboxOption | null>(initial ?? null)
  const search = useDebouncedValue(query.trim(), 250)
  const diners = useDiners({ page: 1, limit: 20, search: search || undefined, status: 'active' })
  const items = diners.data?.items ?? []
  const options = items.map(dinerOption)
  const known = options.some((option) => option.value === value)
  const fallback = value && !known ? (picked?.value === value ? picked : initial) : null
  const all = fallback ? [fallback, ...options] : options
  return (
    <Combobox
      id={id}
      label={label}
      value={value}
      options={all}
      placeholder='Search name or card number'
      searchPlaceholder='Search name or card number'
      emptyText={diners.isPending ? 'Loading…' : 'No diners found'}
      invalid={invalid}
      highlightSelected={false}
      className='sm:w-full'
      onSearch={setQuery}
      onChange={(next) => {
        const option = all.find((item) => item.value === next)
        setPicked(option ?? null)
        onChange(
          next,
          items.find((diner) => String(diner.id) === next)
        )
      }}
    />
  )
}
