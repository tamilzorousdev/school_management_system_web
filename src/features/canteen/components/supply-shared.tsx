import { useMemo, type ReactNode } from 'react'
import { Combobox } from '@/components/common/combobox'
import { FilterSelect } from '@/components/common/list-toolbar'
import {
  useCanteenCooks,
  useCanteenFoodItems,
  useStockItems,
  useSuppliers,
  type StockItem,
} from '../api-supply'

export function FormAlert({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p
      role='alert'
      className='rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive'
    >
      {message}
    </p>
  )
}

interface PickerProps {
  id: string
  label: string
  value?: string
  onChange: (value: string | undefined) => void
  allLabel?: string
  invalid?: boolean
  placeholder?: string
}

interface Choice {
  value: string
  label: string
  hint?: string
}

function Picker({
  options,
  allLabel,
  placeholder,
  ...props
}: PickerProps & { options: Choice[]; placeholder: string }) {
  if (allLabel) return <FilterSelect {...props} options={options} allLabel={allLabel} />
  return <Combobox {...props} options={options} placeholder={placeholder} />
}

export function SupplierPicker(props: PickerProps) {
  const suppliers = useSuppliers({ limit: 100, active: true, sort: 'name', order: 'asc' })
  const options = useMemo(
    () =>
      (suppliers.data?.items ?? []).map((item) => ({ value: String(item.id), label: item.name })),
    [suppliers.data]
  )
  return (
    <Picker {...props} options={options} placeholder={props.placeholder ?? 'Choose supplier'} />
  )
}

export function StockItemPicker({
  onPick,
  ...props
}: PickerProps & { onPick?: (item: StockItem | undefined) => void }) {
  const items = useStockItems({ limit: 100, active: true, sort: 'name', order: 'asc' })
  const list = items.data?.items
  const options = useMemo(
    () =>
      (list ?? []).map((item) => ({ value: String(item.id), label: item.name, hint: item.unit })),
    [list]
  )
  return (
    <Picker
      {...props}
      options={options}
      placeholder={props.placeholder ?? 'Choose stock item'}
      onChange={(value) => {
        props.onChange(value)
        onPick?.(list?.find((item) => String(item.id) === value))
      }}
    />
  )
}

export function FoodItemPicker(props: PickerProps) {
  const items = useCanteenFoodItems()
  const options = useMemo(
    () => (items.data?.items ?? []).map((item) => ({ value: String(item.id), label: item.name })),
    [items.data]
  )
  return <Picker {...props} options={options} placeholder={props.placeholder ?? 'Choose dish'} />
}

export function CookPicker(props: PickerProps) {
  const cooks = useCanteenCooks()
  const options = useMemo(
    () => (cooks.data?.items ?? []).map((item) => ({ value: String(item.id), label: item.name })),
    [cooks.data]
  )
  return <Picker {...props} options={options} placeholder={props.placeholder ?? 'Choose cook'} />
}

export function RowActions({ children }: { children: ReactNode }) {
  return (
    <span
      className='flex items-center justify-end gap-0.5'
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {children}
    </span>
  )
}
