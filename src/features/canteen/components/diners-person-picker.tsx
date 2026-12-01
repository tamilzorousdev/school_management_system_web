import { useState } from 'react'
import { Combobox, type ComboboxOption } from '@/components/common/combobox'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { useStaffOptions, useStudentOptions, type DinerType } from '../api-sales'

export function DinersPersonPicker({
  id,
  personType,
  value,
  invalid,
  onChange,
}: {
  id: string
  personType: DinerType
  value?: string
  invalid?: boolean
  onChange: (value: string | undefined) => void
}) {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<ComboboxOption | null>(null)
  const search = useDebouncedValue(query.trim(), 250)
  const students = useStudentOptions(search, personType === 'student')
  const staff = useStaffOptions(search, personType === 'staff')
  const options: ComboboxOption[] =
    personType === 'student'
      ? (students.data?.items ?? []).map((student) => ({
          value: String(student.id),
          label: student.full_name,
          hint: [student.admission_no, student.class?.name, student.section?.name]
            .filter(Boolean)
            .join(' · '),
        }))
      : (staff.data?.items ?? []).map((member) => ({
          value: String(member.id),
          label: member.name,
          hint: `${member.employee_no} · ${member.designation}`,
        }))
  const known = options.some((option) => option.value === value)
  const all = value && !known && picked?.value === value ? [picked, ...options] : options
  const pending = personType === 'student' ? students.isPending : staff.isPending
  const noun = personType === 'student' ? 'student' : 'staff member'
  return (
    <Combobox
      id={id}
      label={personType === 'student' ? 'Student' : 'Staff member'}
      value={value}
      options={all}
      placeholder={`Search a ${noun}`}
      searchPlaceholder={
        personType === 'student'
          ? 'Search name or admission number'
          : 'Search name or employee number'
      }
      emptyText={pending ? 'Loading…' : `No ${noun} found`}
      invalid={invalid}
      highlightSelected={false}
      className='sm:w-full'
      onSearch={setQuery}
      onChange={(next) => {
        setPicked(all.find((option) => option.value === next) ?? null)
        onChange(next)
      }}
    />
  )
}
