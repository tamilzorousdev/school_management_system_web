import * as React from 'react'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export interface DatePickerProps {
  id?: string
  name?: string
  value?: string // 'YYYY-MM-DD'
  defaultValue?: string
  onChange?:
    | ((value: string) => void)
    | ((value: string, e: React.ChangeEvent<HTMLInputElement>) => void)
    | ((e: React.ChangeEvent<HTMLInputElement>) => void)
  min?: string // 'YYYY-MM-DD'
  max?: string // 'YYYY-MM-DD'
  placeholder?: string
  disabled?: boolean
  className?: string
  invalid?: boolean
  required?: boolean
  align?: 'start' | 'center' | 'end'
  size?: 'default' | 'sm'
  clearable?: boolean
  allowInput?: boolean
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

function parseDate(iso?: string | null): { year: number; month: number; day: number } | null {
  if (!iso || typeof iso !== 'string') return null
  const cleaned = iso.slice(0, 10)
  const parts = cleaned.split('-').map(Number)
  if (parts.length !== 3 || parts.some(isNaN)) return null
  const [y, m, d] = parts
  if (y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) return null
  return { year: y, month: m - 1, day: d }
}

function toIso(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0')
  const m = String(month + 1).padStart(2, '0')
  const d = String(day).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDisplay(iso?: string | null): string {
  const p = parseDate(iso)
  if (!p) return ''
  return `${String(p.day).padStart(2, '0')} ${MONTH_SHORT[p.month]} ${p.year}`
}

function formatDmy(iso?: string | null): string {
  const p = parseDate(iso)
  if (!p) return ''
  return `${String(p.day).padStart(2, '0')}-${String(p.month + 1).padStart(2, '0')}-${p.year}`
}

function formatTypingDmy(raw: string): string {
  if (!raw.includes('-')) {
    const digits = raw.replace(/\D/g, '').slice(0, 8)
    if (digits.length <= 2) return digits
    if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`
    return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`
  }

  const parts = raw.split('-')
  const day = (parts[0] ?? '').replace(/\D/g, '')
  const month = (parts[1] ?? '').replace(/\D/g, '')
  const year = parts.slice(2).join('').replace(/\D/g, '')

  if (parts.length === 2) {
    if (month.length > 2) {
      return `${day.slice(0, 2)}-${month.slice(0, 2)}-${month.slice(2, 6)}`
    }
    return `${day.slice(0, 2)}-${month}`
  }

  return `${day.slice(0, 2)}-${month.slice(0, 2)}-${year.slice(0, 4)}`
}

function parseDmyToIso(text: string, min?: string, max?: string, lenient = false): string | null {
  const pattern = lenient ? /^(\d{1,2})-(\d{1,2})-(\d{4})$/ : /^(\d{2})-(\d{2})-(\d{4})$/
  const match = text.trim().match(pattern)
  if (!match) return null
  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const check = new Date(Date.UTC(year, month - 1, day))
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  const iso = toIso(year, month - 1, day)
  if (min && iso < min) return null
  if (max && iso > max) return null
  return iso
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
}

function getFirstDayOfWeek(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 1)).getUTCDay()
}

function getTodayIst(): { year: number; month: number; day: number; iso: string } {
  const now = new Date()
  try {
    const iso = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now)
    const parsed = parseDate(iso)
    if (parsed) return { ...parsed, iso }
  } catch {
    // Fallback to local clock if Intl timeZone is unavailable
  }
  return {
    year: now.getFullYear(),
    month: now.getMonth(),
    day: now.getDate(),
    iso: toIso(now.getFullYear(), now.getMonth(), now.getDate()),
  }
}

export function DatePicker({
  id,
  name,
  value,
  defaultValue,
  onChange,
  min,
  max,
  placeholder = 'dd-mm-yyyy',
  disabled = false,
  className,
  invalid = false,
  required = false,
  align = 'start',
  size = 'default',
  clearable = true,
  allowInput = true,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)

  const [uncontrolledIso, setUncontrolledIso] = React.useState(defaultValue || '')
  const selectedIso = value !== undefined ? value || '' : uncontrolledIso
  const selectedParsed = React.useMemo(() => parseDate(selectedIso), [selectedIso])
  const [editingText, setEditingText] = React.useState<string | null>(null)

  const today = getTodayIst()

  // Explicit user navigation state (when browsing away from selected date)
  const [navYear, setNavYear] = React.useState<number | null>(null)
  const [navMonth, setNavMonth] = React.useState<number | null>(null)

  const viewYear = navYear ?? selectedParsed?.year ?? today.year
  const viewMonth = navMonth ?? selectedParsed?.month ?? today.month

  // Current view: 'days' | 'months' | 'years'
  const [viewMode, setViewMode] = React.useState<'days' | 'months' | 'years'>('days')

  const minParsed = React.useMemo(() => parseDate(min), [min])
  const maxParsed = React.useMemo(() => parseDate(max), [max])

  const isDateDisabled = (y: number, m: number, d: number) => {
    const iso = toIso(y, m, d)
    if (min && iso < min) return true
    if (max && iso > max) return true
    return false
  }

  const isMonthDisabled = (monthIdx: number) => {
    if (
      minParsed &&
      (viewYear < minParsed.year || (viewYear === minParsed.year && monthIdx < minParsed.month))
    ) {
      return true
    }
    if (
      maxParsed &&
      (viewYear > maxParsed.year || (viewYear === maxParsed.year && monthIdx > maxParsed.month))
    ) {
      return true
    }
    return false
  }

  const isYearDisabled = (yr: number) => {
    if (minParsed && yr < minParsed.year) return true
    if (maxParsed && yr > maxParsed.year) return true
    return false
  }

  const [pendingIso, setPendingIso] = React.useState<string>(selectedIso)
  const displayText = editingText ?? formatDmy(open && pendingIso ? pendingIso : selectedIso)

  // Reset to days view whenever popover opens or closes
  const handleOpenChange = (newOpen: boolean) => {
    if (disabled) return
    setOpen(newOpen)
    if (newOpen) {
      setViewMode('days')
      setPendingIso(selectedIso || '')
      setNavYear(selectedParsed?.year ?? today.year)
      setNavMonth(selectedParsed?.month ?? today.month)
    } else {
      setNavYear(null)
      setNavMonth(null)
    }
  }

  const triggerChange = (newIso: string) => {
    setUncontrolledIso(newIso)
    if (!onChange) return
    const eventLike = {
      target: { value: newIso, id, name },
      currentTarget: { value: newIso, id, name },
      type: 'change',
      toString: () => newIso,
    } as unknown as React.ChangeEvent<HTMLInputElement>

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(onChange as any)(newIso, eventLike)
    } catch (err) {
      if (err instanceof TypeError) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(onChange as any)(eventLike)
      } else {
        throw err
      }
    }
  }

  const commitEditingText = () => {
    if (editingText !== null) {
      if (!editingText.trim()) {
        if (selectedIso) triggerChange('')
      } else {
        const iso = parseDmyToIso(editingText, min, max, true)
        if (iso && iso !== selectedIso) triggerChange(iso)
      }
    }
    setEditingText(null)
  }

  const handleSelectDay = (year: number, month: number, day: number) => {
    const iso = toIso(year, month, day)
    setEditingText(null)
    setPendingIso(iso)
  }

  const handleDoubleClickDay = (year: number, month: number, day: number) => {
    const iso = toIso(year, month, day)
    setEditingText(null)
    setPendingIso(iso)
    triggerChange(iso)
    setOpen(false)
  }

  const handleApply = () => {
    if (pendingIso) {
      triggerChange(pendingIso)
    }
    setOpen(false)
  }

  const handleClear = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    setPendingIso('')
    triggerChange('')
    setOpen(false)
  }

  const handleToday = () => {
    if (isDateDisabled(today.year, today.month, today.day)) return
    setEditingText(null)
    setPendingIso(today.iso)
    setNavYear(today.year)
    setNavMonth(today.month)
    setViewMode('days')
  }

  // Month navigation
  const prevMonth = () => {
    if (viewMonth === 0) {
      setNavMonth(11)
      setNavYear(viewYear - 1)
    } else {
      setNavMonth(viewMonth - 1)
      setNavYear(viewYear)
    }
  }

  const nextMonth = () => {
    if (viewMonth === 11) {
      setNavMonth(0)
      setNavYear(viewYear + 1)
    } else {
      setNavMonth(viewMonth + 1)
      setNavYear(viewYear)
    }
  }

  // Year decade navigation
  const decadeStart = Math.floor(viewYear / 12) * 12
  const decadeYears = Array.from({ length: 12 }, (_, i) => decadeStart + i)

  // Generate calendar days
  const daysInMonth = getDaysInMonth(viewYear, viewMonth)
  const firstDay = getFirstDayOfWeek(viewYear, viewMonth)
  const daysInPrevMonth = getDaysInMonth(
    viewMonth === 0 ? viewYear - 1 : viewYear,
    viewMonth === 0 ? 11 : viewMonth - 1
  )

  const calendarCells = React.useMemo(() => {
    const cells: { year: number; month: number; day: number; isCurrentMonth: boolean }[] = []

    // Previous month padding
    for (let i = firstDay - 1; i >= 0; i--) {
      const prevY = viewMonth === 0 ? viewYear - 1 : viewYear
      const prevM = viewMonth === 0 ? 11 : viewMonth - 1
      cells.push({
        year: prevY,
        month: prevM,
        day: daysInPrevMonth - i,
        isCurrentMonth: false,
      })
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        year: viewYear,
        month: viewMonth,
        day: d,
        isCurrentMonth: true,
      })
    }

    // Next month padding to fill 42 cells (6 rows)
    const remaining = 42 - cells.length
    for (let d = 1; d <= remaining; d++) {
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear
      const nextM = viewMonth === 11 ? 0 : viewMonth + 1
      cells.push({
        year: nextY,
        month: nextM,
        day: d,
        isCurrentMonth: false,
      })
    }

    return cells
  }, [viewYear, viewMonth, daysInMonth, firstDay, daysInPrevMonth])

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {allowInput ? (
        <div
          data-slot='date-picker'
          className={cn(
            'group relative flex w-full min-w-0 items-center justify-between rounded-md border border-[#D0D5DD] bg-white px-3 text-left text-sm shadow-xs transition-colors outline-none',
            'focus-within:border-[#127D48] focus-within:ring-[3px] focus-within:ring-[#127D48]/20 hover:border-slate-300',
            disabled && 'cursor-not-allowed opacity-50',
            invalid &&
              'border-destructive focus-within:border-destructive focus-within:ring-destructive/20',
            size === 'sm' ? 'h-8 text-xs' : 'h-9',
            className
          )}
        >
          <div className='flex w-full min-w-0 items-center gap-2'>
            <PopoverTrigger asChild>
              <button
                type='button'
                disabled={disabled}
                aria-label='Open calendar'
                className='shrink-0 rounded-sm text-[#159053] transition-colors outline-none hover:text-[#0E6339] disabled:cursor-not-allowed'
              >
                <CalendarIcon
                  className={cn(
                    'shrink-0 text-[#159053] transition-colors',
                    size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
                  )}
                />
              </button>
            </PopoverTrigger>
            <input
              id={id}
              name={name}
              type='text'
              inputMode='numeric'
              value={displayText}
              placeholder={placeholder}
              disabled={disabled}
              required={required}
              aria-invalid={invalid}
              maxLength={10}
              onChange={(e) => {
                const formatted = formatTypingDmy(e.target.value)
                if (!formatted) {
                  setEditingText('')
                  setPendingIso('')
                  return
                }
                const iso = parseDmyToIso(formatted, min, max)
                if (iso) {
                  setEditingText(null)
                  setPendingIso(iso)
                  triggerChange(iso)
                } else {
                  setEditingText(formatted)
                }
              }}
              onBlur={commitEditingText}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitEditingText()
              }}
              className='w-full min-w-0 bg-transparent font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400 disabled:cursor-not-allowed dark:text-slate-100'
            />
          </div>

          {clearable && (selectedIso || displayText) && !disabled && (
            <button
              type='button'
              aria-label='Clear date'
              onClick={(e) => {
                setEditingText(null)
                handleClear(e)
              }}
              className='ml-1.5 shrink-0 rounded-sm p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            >
              <X className='h-3.5 w-3.5' />
            </button>
          )}
        </div>
      ) : (
        <PopoverTrigger asChild>
          <button
            type='button'
            id={id}
            name={name}
            disabled={disabled}
            data-slot='date-picker'
            className={cn(
              'group relative flex w-full min-w-0 items-center justify-between rounded-md border border-[#D0D5DD] bg-white px-3 text-left text-sm shadow-xs transition-colors outline-none select-none',
              'hover:border-slate-300 hover:bg-[#F9FAFB] focus-visible:border-[#127D48] focus-visible:ring-[3px] focus-visible:ring-[#127D48]/20',
              disabled && 'cursor-not-allowed opacity-50',
              invalid &&
                'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20',
              size === 'sm' ? 'h-8 text-xs' : 'h-9',
              className
            )}
            aria-required={required}
            aria-invalid={invalid}
          >
            <div className='flex items-center gap-2 truncate overflow-hidden'>
              <CalendarIcon
                className={cn(
                  'shrink-0 text-[#159053] transition-colors',
                  size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
                )}
              />
              {selectedIso ? (
                <span className='font-medium text-slate-800 dark:text-slate-100'>
                  {formatDisplay(selectedIso)}
                </span>
              ) : (
                <span className='text-slate-400'>{placeholder}</span>
              )}
            </div>

            <div className='ml-1.5 flex shrink-0 items-center gap-1'>
              {clearable && selectedIso && !disabled && (
                <span
                  role='button'
                  tabIndex={0}
                  aria-label='Clear date'
                  onClick={handleClear}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleClear()
                    }
                  }}
                  className='rounded-sm p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                >
                  <X className='h-3.5 w-3.5' />
                </span>
              )}
            </div>
          </button>
        </PopoverTrigger>
      )}

      <PopoverContent
        align={align}
        sideOffset={6}
        collisionPadding={8}
        className='table-typography z-50 flex max-h-[var(--radix-popover-content-available-height)] w-[286px] flex-col gap-2.5 overflow-hidden rounded-lg border border-[#DFE4E1] bg-[#FFFFFF] p-3.5 text-slate-800 shadow-[0px_4px_8px_-2px_#0F171414,0px_2px_4px_-2px_#0F17140A] outline-none select-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
      >
        <div className='flex shrink-0 items-center justify-between'>
          {viewMode === 'days' && (
            <>
              <button
                type='button'
                onClick={prevMonth}
                aria-label='Previous month'
                className='flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
              >
                <ChevronLeft className='h-4 w-4' />
              </button>

              <button
                type='button'
                onClick={() => setViewMode('months')}
                className='text-[14.5px] font-semibold text-slate-800 transition-colors hover:text-[#159053] dark:text-slate-100 dark:hover:text-emerald-400'
              >
                {MONTH_NAMES[viewMonth]} {viewYear}
              </button>

              <button
                type='button'
                onClick={nextMonth}
                aria-label='Next month'
                className='flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
              >
                <ChevronRight className='h-4 w-4' />
              </button>
            </>
          )}

          {viewMode === 'months' && (
            <>
              <button
                type='button'
                onClick={() => setNavYear(viewYear - 1)}
                aria-label='Previous year'
                className='flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
              >
                <ChevronLeft className='h-4 w-4' />
              </button>

              <button
                type='button'
                onClick={() => setViewMode('years')}
                className='text-[14.5px] font-semibold text-slate-800 transition-colors hover:text-[#159053] dark:text-slate-100 dark:hover:text-emerald-400'
              >
                {viewYear}
              </button>

              <button
                type='button'
                onClick={() => setNavYear(viewYear + 1)}
                aria-label='Next year'
                className='flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
              >
                <ChevronRight className='h-4 w-4' />
              </button>
            </>
          )}

          {viewMode === 'years' && (
            <>
              <button
                type='button'
                onClick={() => setNavYear(viewYear - 12)}
                aria-label='Previous decade'
                className='flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
              >
                <ChevronLeft className='h-4 w-4' />
              </button>

              <span className='text-[14.5px] font-semibold text-slate-800 dark:text-slate-100'>
                {decadeStart} – {decadeStart + 11}
              </span>

              <button
                type='button'
                onClick={() => setNavYear(viewYear + 12)}
                aria-label='Next decade'
                className='flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
              >
                <ChevronRight className='h-4 w-4' />
              </button>
            </>
          )}
        </div>

        <div className='min-h-0 flex-1 overflow-y-auto'>
          {viewMode === 'days' && (
            <div>
              {/* Weekday labels */}
              <div className='mb-2 grid grid-cols-7 gap-1 text-center'>
                {WEEKDAYS.map((day) => (
                  <span
                    key={day}
                    className='text-[12px] font-normal text-slate-400 dark:text-slate-500'
                  >
                    {day}
                  </span>
                ))}
              </div>

              {/* Days Grid */}
              <div className='grid grid-cols-7 gap-x-1 gap-y-1'>
                {calendarCells.map((cell, idx) => {
                  const cellIso = toIso(cell.year, cell.month, cell.day)
                  const activeIso = pendingIso || selectedIso
                  const isSelected = activeIso === cellIso
                  const isToday = today.iso === cellIso
                  const disabledCell = isDateDisabled(cell.year, cell.month, cell.day)

                  return (
                    <button
                      key={`${cell.year}-${cell.month}-${cell.day}-${idx}`}
                      type='button'
                      disabled={disabledCell}
                      onClick={() => handleSelectDay(cell.year, cell.month, cell.day)}
                      onDoubleClick={() => handleDoubleClickDay(cell.year, cell.month, cell.day)}
                      className={cn(
                        'mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-[13px] transition-all',
                        // Non-current month days (muted gray like 29, 30, 1, 2, 3, 4, 5 in screenshot)
                        !cell.isCurrentMonth && 'font-normal text-slate-300 dark:text-slate-600',
                        // Current month normal days
                        cell.isCurrentMonth &&
                          !isSelected &&
                          !isToday &&
                          'font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
                        // Today outline box
                        isToday &&
                          !isSelected &&
                          'border border-[#127D48] font-semibold text-[#127D48] hover:bg-[#EAF7F0]',
                        // Selected date filled solid green
                        isSelected &&
                          'bg-[#127D48] font-semibold text-white shadow-xs hover:bg-[#0E6339]',
                        disabledCell && 'pointer-events-none cursor-not-allowed opacity-20'
                      )}
                    >
                      {cell.day}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* View Mode: Months */}
          {viewMode === 'months' && (
            <div className='grid grid-cols-3 gap-2 py-1'>
              {MONTH_SHORT.map((name, idx) => {
                const isSelected =
                  selectedParsed?.year === viewYear && selectedParsed?.month === idx
                const isCurrent = today.year === viewYear && today.month === idx
                const disabledMonth = isMonthDisabled(idx)

                return (
                  <button
                    key={name}
                    type='button'
                    disabled={disabledMonth}
                    onClick={() => {
                      setNavMonth(idx)
                      setViewMode('days')
                    }}
                    className={cn(
                      'flex h-10 items-center justify-center rounded-xl text-xs font-semibold transition-all',
                      isSelected
                        ? 'bg-[#159053] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                      isCurrent &&
                        !isSelected &&
                        'border border-[#159053] font-bold text-[#159053]',
                      disabledMonth && 'pointer-events-none cursor-not-allowed opacity-25'
                    )}
                  >
                    {name}
                  </button>
                )
              })}
            </div>
          )}

          {/* View Mode: Years */}
          {viewMode === 'years' && (
            <div className='grid grid-cols-3 gap-2 py-1'>
              {decadeYears.map((yr) => {
                const isSelected = selectedParsed?.year === yr
                const isCurrent = today.year === yr
                const disabledYear = isYearDisabled(yr)

                return (
                  <button
                    key={yr}
                    type='button'
                    disabled={disabledYear}
                    onClick={() => {
                      setNavYear(yr)
                      setViewMode('months')
                    }}
                    className={cn(
                      'flex h-10 items-center justify-center rounded-xl text-xs font-semibold transition-all',
                      isSelected
                        ? 'bg-[#159053] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                      isCurrent &&
                        !isSelected &&
                        'border border-[#159053] font-bold text-[#159053]',
                      disabledYear && 'pointer-events-none cursor-not-allowed opacity-25'
                    )}
                  >
                    {yr}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className='shrink-0 border-t border-slate-100 dark:border-slate-800' />

        <div className='flex shrink-0 items-center justify-between text-[13px]'>
          <button
            type='button'
            onClick={handleToday}
            className='cursor-pointer font-semibold text-[#127D48] transition-colors hover:underline'
          >
            Today
          </button>

          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={handleClear}
              className='rounded-md border border-[#D0D5DD] bg-white px-3 py-1 text-xs font-semibold text-[#344054] shadow-xs transition-colors hover:bg-slate-50'
            >
              Clear
            </button>
            <button
              type='button'
              disabled={!pendingIso}
              onClick={handleApply}
              className='rounded-md bg-[#127D48] px-3.5 py-1 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0E6339] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#127D48]'
            >
              Apply
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export interface DateTimePickerProps {
  id?: string
  value?: string // 'YYYY-MM-DDTHH:mm'
  onChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  invalid?: boolean
  align?: 'start' | 'center' | 'end'
  clearable?: boolean
}

const HOURS_12 = ['12', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11']
const MINUTES_STEP = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55']

function parseDateTime(val?: string | null) {
  if (!val || typeof val !== 'string') return null
  const [datePart, timePart] = val.split('T')
  const d = parseDate(datePart)
  if (!d) return null
  const [hhRaw, mmRaw] = (timePart ?? '09:00').split(':').map(Number)
  const hh24 = Number.isFinite(hhRaw) && hhRaw >= 0 && hhRaw <= 23 ? hhRaw : 9
  const mm = Number.isFinite(mmRaw) && mmRaw >= 0 && mmRaw <= 59 ? mmRaw : 0
  const period: 'AM' | 'PM' = hh24 >= 12 ? 'PM' : 'AM'
  const hh12 = hh24 % 12 === 0 ? 12 : hh24 % 12
  return {
    dateIso: toIso(d.year, d.month, d.day),
    hour12: String(hh12).padStart(2, '0'),
    minute: String(mm).padStart(2, '0'),
    period,
  }
}

function toDateTimeValue(dateIso: string, hour12: string, minute: string, period: 'AM' | 'PM') {
  let h = Number(hour12) % 12
  if (period === 'PM') h += 12
  return `${dateIso}T${String(h).padStart(2, '0')}:${minute}`
}

function formatDateTimeDisplay(val?: string | null): string {
  const parsed = parseDateTime(val)
  if (!parsed) return ''
  return `${formatDisplay(parsed.dateIso)}, ${parsed.hour12}:${parsed.minute} ${parsed.period}`
}

export function DateTimePicker({
  id,
  value,
  onChange,
  placeholder = 'Select date & time',
  disabled = false,
  className,
  invalid = false,
  align = 'start',
  clearable = true,
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false)
  const today = getTodayIst()

  const parsed = React.useMemo(() => parseDateTime(value), [value])
  const [viewYear, setViewYear] = React.useState(() => parseDate(value)?.year ?? today.year)
  const [viewMonth, setViewMonth] = React.useState(() => parseDate(value)?.month ?? today.month)
  const [pendingDate, setPendingDate] = React.useState<string>(parsed?.dateIso ?? today.iso)
  const [pendingHour, setPendingHour] = React.useState<string>(parsed?.hour12 ?? '09')
  const [pendingMinute, setPendingMinute] = React.useState<string>(parsed?.minute ?? '00')
  const [pendingPeriod, setPendingPeriod] = React.useState<'AM' | 'PM'>(parsed?.period ?? 'AM')

  const handleOpenChange = (next: boolean) => {
    if (disabled) return
    if (next) {
      const p = parseDateTime(value)
      const d = parseDate(value)
      setViewYear(d?.year ?? today.year)
      setViewMonth(d?.month ?? today.month)
      setPendingDate(p?.dateIso ?? today.iso)
      setPendingHour(p?.hour12 ?? '09')
      setPendingMinute(p?.minute ?? '00')
      setPendingPeriod(p?.period ?? 'AM')
    }
    setOpen(next)
  }

  const daysInMonth = getDaysInMonth(viewYear, viewMonth)
  const firstDay = getFirstDayOfWeek(viewYear, viewMonth)
  const prevMonthInfo =
    viewMonth === 0 ? { y: viewYear - 1, m: 11 } : { y: viewYear, m: viewMonth - 1 }
  const daysInPrevMonth = getDaysInMonth(prevMonthInfo.y, prevMonthInfo.m)

  const calendarCells = React.useMemo(() => {
    const cells: { year: number; month: number; day: number; isCurrentMonth: boolean }[] = []
    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push({
        year: prevMonthInfo.y,
        month: prevMonthInfo.m,
        day: daysInPrevMonth - i,
        isCurrentMonth: false,
      })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ year: viewYear, month: viewMonth, day: d, isCurrentMonth: true })
    }
    const remaining = 42 - cells.length
    for (let d = 1; d <= remaining; d++) {
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear
      const nextM = viewMonth === 11 ? 0 : viewMonth + 1
      cells.push({ year: nextY, month: nextM, day: d, isCurrentMonth: false })
    }
    return cells
  }, [
    viewYear,
    viewMonth,
    daysInMonth,
    firstDay,
    daysInPrevMonth,
    prevMonthInfo.y,
    prevMonthInfo.m,
  ])

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const minuteOptions = React.useMemo(() => {
    if (MINUTES_STEP.includes(pendingMinute)) return MINUTES_STEP
    return [...MINUTES_STEP, pendingMinute].sort()
  }, [pendingMinute])

  const applyValue = () => {
    onChange?.(toDateTimeValue(pendingDate, pendingHour, pendingMinute, pendingPeriod))
    setOpen(false)
  }

  const clearValue = (e?: React.MouseEvent | React.KeyboardEvent) => {
    e?.stopPropagation()
    onChange?.('')
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type='button'
          id={id}
          disabled={disabled}
          className={cn(
            'group relative flex h-9 w-full min-w-0 items-center justify-between rounded-md border border-[#D0D5DD] bg-white px-3 text-left text-sm shadow-xs transition-colors outline-none select-none',
            'hover:border-slate-300 hover:bg-[#F9FAFB] focus-visible:border-[#127D48] focus-visible:ring-[3px] focus-visible:ring-[#127D48]/20',
            disabled && 'cursor-not-allowed opacity-50',
            invalid &&
              'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20',
            className
          )}
        >
          <div className='flex items-center gap-2 truncate overflow-hidden'>
            <CalendarIcon className='h-4 w-4 shrink-0 text-[#159053]' />
            {value ? (
              <span className='font-medium text-slate-800 dark:text-slate-100'>
                {formatDateTimeDisplay(value)}
              </span>
            ) : (
              <span className='text-slate-400'>{placeholder}</span>
            )}
          </div>
          {clearable && value && !disabled && (
            <span
              role='button'
              tabIndex={0}
              aria-label='Clear date and time'
              onClick={clearValue}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  clearValue(e)
                }
              }}
              className='ml-1.5 rounded-sm p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700'
            >
              <X className='h-3.5 w-3.5' />
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align={align}
        sideOffset={6}
        collisionPadding={8}
        className='z-50 flex max-h-[var(--radix-popover-content-available-height)] w-auto flex-col overflow-hidden rounded-lg border border-[#DFE4E1] bg-white p-4 text-slate-800 shadow-[0px_4px_8px_-2px_#0F171414,0px_2px_4px_-2px_#0F17140A] outline-none select-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
      >
        <div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto sm:flex-row'>
          {/* Calendar Side */}
          <div className='flex w-[254px] flex-col gap-3'>
            <div className='flex items-center justify-between'>
              <button
                type='button'
                onClick={prevMonth}
                aria-label='Previous month'
                className='flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900'
              >
                <ChevronLeft className='h-4 w-4' />
              </button>
              <span className='text-[14px] font-semibold text-slate-800 dark:text-slate-100'>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </span>
              <button
                type='button'
                onClick={nextMonth}
                aria-label='Next month'
                className='flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900'
              >
                <ChevronRight className='h-4 w-4' />
              </button>
            </div>

            <div>
              <div className='mb-1.5 grid grid-cols-7 gap-1 text-center'>
                {WEEKDAYS.map((day) => (
                  <span key={day} className='text-[12px] font-normal text-slate-400'>
                    {day}
                  </span>
                ))}
              </div>
              <div className='grid grid-cols-7 gap-1'>
                {calendarCells.map((cell, idx) => {
                  const cellIso = toIso(cell.year, cell.month, cell.day)
                  const isSelected = pendingDate === cellIso
                  const isToday = today.iso === cellIso
                  return (
                    <button
                      key={`${cellIso}-${idx}`}
                      type='button'
                      onClick={() => {
                        setPendingDate(cellIso)
                        if (!cell.isCurrentMonth) {
                          setViewYear(cell.year)
                          setViewMonth(cell.month)
                        }
                      }}
                      className={cn(
                        'mx-auto flex h-8 w-8 items-center justify-center rounded-md text-[13px] transition-all',
                        !cell.isCurrentMonth && 'font-normal text-slate-300',
                        cell.isCurrentMonth &&
                          !isSelected &&
                          !isToday &&
                          'font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200',
                        isToday &&
                          !isSelected &&
                          'border border-[#127D48] font-semibold text-[#127D48] hover:bg-[#EAF7F0]',
                        isSelected && 'bg-[#127D48] font-semibold text-white hover:bg-[#0E6339]'
                      )}
                    >
                      {cell.day}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Time Side */}
          <div className='flex flex-col justify-between border-t border-[#EDF0EE] pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3 dark:border-slate-800'>
            <div className='grid grid-cols-3 gap-1.5'>
              <div className='flex max-h-[210px] flex-col gap-1 overflow-y-auto pr-0.5'>
                {HOURS_12.map((h) => (
                  <button
                    key={h}
                    type='button'
                    onClick={() => setPendingHour(h)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-center text-xs font-medium transition-colors',
                      pendingHour === h
                        ? 'bg-[#127D48] font-semibold text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    )}
                  >
                    {h}
                  </button>
                ))}
              </div>
              <div className='flex max-h-[210px] flex-col gap-1 overflow-y-auto pr-0.5'>
                {minuteOptions.map((m) => (
                  <button
                    key={m}
                    type='button'
                    onClick={() => setPendingMinute(m)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-center text-xs font-medium transition-colors',
                      pendingMinute === m
                        ? 'bg-[#127D48] font-semibold text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className='flex flex-col gap-1'>
                {(['AM', 'PM'] as const).map((p) => (
                  <button
                    key={p}
                    type='button'
                    onClick={() => setPendingPeriod(p)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-center text-xs font-medium transition-colors',
                      pendingPeriod === p
                        ? 'bg-[#127D48] font-semibold text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <span className='mt-2 text-[11px] text-slate-400'>IST (UTC+5:30)</span>
          </div>
        </div>

        <div className='my-3 shrink-0 border-t border-slate-100 dark:border-slate-800' />

        <div className='flex shrink-0 items-center justify-between text-[13px]'>
          <button
            type='button'
            onClick={() => {
              setPendingDate(today.iso)
              setViewYear(today.year)
              setViewMonth(today.month)
            }}
            className='cursor-pointer font-semibold text-[#127D48] hover:underline'
          >
            Today
          </button>
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={() => clearValue()}
              className='rounded-md border border-[#C6CEC9] bg-white px-3 py-1 text-xs font-medium text-[#171B19] hover:bg-[#F9FAFB]'
            >
              Clear
            </button>
            <button
              type='button'
              onClick={applyValue}
              className='rounded-md bg-[#127D48] px-3.5 py-1 text-xs font-semibold text-white hover:bg-[#0E6339]'
            >
              Apply
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
