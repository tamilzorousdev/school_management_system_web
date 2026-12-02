import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Combobox } from '@/components/common/combobox'
import { staffApi } from '@/features/staff/api'
import { useDebouncedValue } from '@/hooks/use-debounce'

export function StaffLinkPicker({
  id,
  value,
  invalid,
  onChange,
}: {
  id: string
  value?: string
  invalid?: boolean
  onChange: (value: string | undefined) => void
}) {
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 300)
  const staff = useQuery({
    queryKey: ['staff', 'list', { page: 1, limit: 20, search, canteen_link: true }],
    queryFn: () => staffApi.list({ page: 1, limit: 20, search: search || undefined }),
    placeholderData: keepPreviousData,
    meta: { silent: true },
  })
  const options = (staff.data?.items ?? []).map((item) => ({
    value: String(item.id),
    label: item.name,
    hint: item.employee_no,
  }))
  const known = options.some((option) => option.value === value)
  const all = value && !known ? [{ value, label: `School staff #${value}` }, ...options] : options
  return (
    <Combobox
      id={id}
      label='School staff member'
      value={value}
      options={all}
      allLabel='Not linked'
      placeholder='Not linked'
      searchPlaceholder='Search staff name or number'
      emptyText={staff.isFetching ? 'Loading…' : 'No staff found'}
      onSearch={setQuery}
      invalid={invalid}
      highlightSelected={false}
      className='sm:w-full'
      onChange={onChange}
    />
  )
}
