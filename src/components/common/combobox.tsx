import { useEffect, useId, useMemo, useRef, useState, type ComponentType, type KeyboardEvent } from 'react'
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { useToolbarSize } from './toolbar-size'

export interface ComboboxOption {
  value: string
  label: string
  hint?: string
  disabled?: boolean
}

export interface ComboboxRowAction {
  label: string
  icon: ComponentType<{ className?: string }>
  onClick: (option: ComboboxOption) => void
  tone?: 'default' | 'destructive'
}

interface ComboboxProps {
  id: string
  label: string
  value?: string
  options: ComboboxOption[]
  onChange: (value: string | undefined) => void
  placeholder: string
  allLabel?: string
  searchPlaceholder?: string
  className?: string
  invalid?: boolean
  highlightSelected?: boolean
  emptyText?: string
  onSearch?: (query: string) => void
  size?: 'default' | 'sm'
  clearable?: boolean
  /** Shown as a row under the list when the typed query has no exact match. */
  onCreate?: (query: string) => void
  /** Icon buttons shown on each row (e.g. edit, delete), hidden on the selected row. */
  rowActions?: ComboboxRowAction[]
}

const VISIBLE_ROWS = 5

export function Combobox({
  id,
  label,
  value,
  options,
  onChange,
  placeholder,
  allLabel,
  searchPlaceholder = 'Search',
  className,
  invalid,
  highlightSelected = true,
  emptyText = 'No options yet',
  onSearch,
  size: sizeProp,
  clearable = false,
  onCreate,
  rowActions,
}: ComboboxProps) {
  const toolbarSize = useToolbarSize()
  const size = sizeProp ?? toolbarSize
  const listId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const items = useMemo(() => {
    const all: ComboboxOption[] = allLabel ? [{ value: '', label: allLabel }, ...options] : options
    const term = query.trim().toLowerCase()
    return term && !onSearch
      ? all.filter((option) => option.label.toLowerCase().includes(term))
      : all
  }, [allLabel, options, query, onSearch])

  const selected = options.find((option) => option.value === value)
  const displayLabel = selected?.label ?? (onSearch && value ? value : undefined)

  useEffect(() => {
    if (!open) return
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const changeOpen = (next: boolean) => {
    setOpen(next)
    setQuery('')
    onSearch?.('')
    if (next) {
      const index = (allLabel ? [{ value: '' }, ...options] : options).findIndex(
        (option) => option.value === (value ?? '')
      )
      setActive(Math.max(0, index))
    }
  }

  const choose = (option: ComboboxOption) => {
    if (option.disabled) return
    onChange(option.value || undefined)
    changeOpen(false)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => Math.min(items.length - 1, index + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(0, index - 1))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActive(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActive(items.length - 1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (items[active]) choose(items[active])
    }
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type='button'
          role='combobox'
          aria-label={label}
          aria-expanded={open}
          aria-controls={listId}
          aria-invalid={invalid || undefined}
          className={cn(
            'flex w-full min-w-0 items-center justify-between gap-2 rounded-md border border-[#D0D5DD] bg-white px-3 text-left text-slate-900 shadow-xs transition-[color,box-shadow,border-color] outline-none sm:w-48 dark:border-border dark:bg-card dark:text-foreground',
            size === 'sm' ? 'h-8 text-[13px]' : 'h-9 text-sm',
            'focus-visible:border-[#127D48] focus-visible:ring-2 focus-visible:ring-[#127D48]/20',
            open && 'border-[#127D48] ring-2 ring-[#127D48]/20 dark:border-[#127D48]',
            invalid &&
              'border-[#D92D20] focus-visible:border-[#D92D20] focus-visible:ring-[#D92D20]/20',
            highlightSelected && displayLabel && 'border-primary/50 text-primary',
            className
          )}
        >
          <span className={cn('truncate', !displayLabel && !allLabel && 'text-muted-foreground')}>
            {displayLabel ?? allLabel ?? placeholder}
          </span>
          <span className='flex shrink-0 items-center gap-1'>
            {clearable && displayLabel && (
              <span
                role='button'
                tabIndex={-1}
                aria-label={`Clear ${label.toLowerCase()}`}
                onPointerDown={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                }}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  setQuery('')
                  onSearch?.('')
                  onChange(undefined)
                }}
                className='rounded-sm p-0.5 text-slate-400 hover:bg-muted hover:text-slate-700 dark:hover:text-slate-200'
              >
                <X className={size === 'sm' ? 'size-3' : 'size-3.5'} />
              </span>
            )}
            <ChevronDown
              className={cn(
                size === 'sm' ? 'size-3.5' : 'size-4',
                'shrink-0 text-slate-500 transition-transform duration-200 dark:text-slate-400',
                open && 'rotate-180 text-slate-900 dark:text-slate-100'
              )}
            />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className='w-[max(var(--radix-popover-trigger-width),14rem)] p-0'
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          ;(event.currentTarget as HTMLElement).querySelector('input')?.focus()
        }}
      >
        <div className='flex items-center gap-2 border-b px-3'>
          <Search className='size-4 shrink-0 text-muted-foreground' />
          <input
            type='text'
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              onSearch?.(event.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            placeholder={searchPlaceholder}
            aria-label={`Search ${label.toLowerCase()}`}
            aria-controls={listId}
            aria-activedescendant={items[active] ? `${listId}-${active}` : undefined}
            className='h-10 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground'
          />
        </div>
        <div
          ref={listRef}
          id={listId}
          role='listbox'
          aria-label={label}
          className='overflow-y-auto overscroll-contain p-1'
          style={{ maxHeight: `calc(${VISIBLE_ROWS} * 2.25rem + 0.5rem)` }}
        >
          {items.length === 0 && !(onCreate && query.trim()) ? (
            <p className='px-3 py-6 text-center text-sm text-muted-foreground'>
              {options.length === 0 ? emptyText : 'No match'}
            </p>
          ) : (
            <>
              {items.map((option, index) => {
                const isSelected = (value ?? '') === option.value
                return (
                  <div
                    key={option.value || '__all'}
                    id={`${listId}-${index}`}
                    data-index={index}
                    role='option'
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    onMouseMove={() => setActive(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(option)}
                    className={cn(
                      'group flex h-9 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm select-none',
                      index === active && 'bg-muted',
                      isSelected && 'font-semibold',
                      option.disabled && 'cursor-not-allowed opacity-50'
                    )}
                  >
                    <Check
                      className={cn('size-4 shrink-0 text-primary', !isSelected && 'invisible')}
                    />
                    <span className='truncate'>{option.label}</span>
                    {option.hint && (
                      <span className='tabular ml-auto shrink-0 text-xs text-muted-foreground'>
                        {option.hint}
                      </span>
                    )}
                    {rowActions && !option.disabled && (
                      <span className='ml-auto flex shrink-0 gap-0.5 opacity-0 group-hover:opacity-100'>
                        {rowActions.map((action) => (
                          <button
                            key={action.label}
                            type='button'
                            aria-label={`${action.label} ${option.label}`}
                            title={action.label}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={(event) => {
                              event.stopPropagation()
                              action.onClick(option)
                            }}
                            className={cn(
                              'rounded-sm p-1 hover:bg-background',
                              action.tone === 'destructive'
                                ? 'text-destructive hover:bg-destructive/10'
                                : 'text-muted-foreground'
                            )}
                          >
                            <action.icon className='size-3.5' />
                          </button>
                        ))}
                      </span>
                    )}
                  </div>
                )
              })}
              {onCreate && query.trim() && !items.some((item) => item.label.toLowerCase() === query.trim().toLowerCase()) && (
                <button
                  type='button'
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onCreate(query.trim())
                    changeOpen(false)
                  }}
                  className='flex h-9 w-full items-center gap-2 rounded-md px-2.5 text-left text-sm select-none hover:bg-muted'
                >
                  <Plus className='size-4 shrink-0 text-primary' />
                  <span className='truncate'>Create new “{query.trim()}”</span>
                </button>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
