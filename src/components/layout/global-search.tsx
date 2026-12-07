import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { GraduationCap, Search, ShieldCheck, UsersRound } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { NAV_GROUPS, type NavPath } from '@/config/nav'
import { can, type Me } from '@/features/auth/api'
import { staffApi } from '@/features/staff/api'
import { studentsApi } from '@/features/students/api'
import { usersApi } from '@/features/users/api'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { cn } from '@/lib/utils'

interface SearchHit {
  key: string
  group: 'Pages' | 'Students' | 'Staff' | 'Users'
  label: string
  hint?: string
  icon: typeof Search
  onSelect: () => void
}

export function GlobalSearch({
  me,
  open,
  onOpenChange,
}: {
  me: Me
  open: boolean
  onOpenChange: (next: boolean) => void
}) {
  const navigate = useNavigate()
  const listRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const trimmed = query.trim()
  const debounced = useDebouncedValue(trimmed, 250)
  const canStudents = can(me, 'students.view')
  const canStaff = can(me, 'staff.view')
  const canUsers = can(me, 'users.view')

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  const setOpen = useCallback(
    (next: boolean) => {
      onOpenChange(next)
      if (!next) {
        setQuery('')
        setActive(0)
      }
    },
    [onOpenChange]
  )

  const permittedPages = useMemo(() => {
    return NAV_GROUPS.flatMap((group) =>
      group.items
        .filter(
          (item) =>
            can(me, item.permission) ||
            (item.to === '/parent-preview' && me.apps.includes('parent')) ||
            (item.to === '/teacher-preview' && me.apps.includes('staff')) ||
            (item.to === '/exams' && me.apps.includes('staff'))
        )
        .map((item) => ({ ...item, groupLabel: group.label }))
    )
  }, [me])

  const pageHits = useMemo(() => {
    const term = trimmed.toLowerCase()
    const list = term
      ? permittedPages.filter(
          (item) =>
            item.label.toLowerCase().includes(term) ||
            item.groupLabel.toLowerCase().includes(term) ||
            item.description.toLowerCase().includes(term) ||
            item.to.toLowerCase().includes(term)
        )
      : permittedPages.slice(0, 10)
    return list.slice(0, term ? 15 : 10).map<SearchHit>((item) => ({
      key: `page:${item.to}`,
      group: 'Pages',
      label: item.label,
      hint: item.groupLabel,
      icon: item.icon,
      onSelect: () => {
        setOpen(false)
        void navigate({ to: item.to as NavPath })
      },
    }))
  }, [permittedPages, trimmed, navigate, setOpen])

  const studentsQuery = useQuery({
    queryKey: ['global-search', 'students', debounced],
    queryFn: () => studentsApi.list({ page: 1, limit: 8, search: debounced }),
    enabled: open && canStudents && debounced.length >= 1,
    meta: { silent: true },
  })

  const staffQuery = useQuery({
    queryKey: ['global-search', 'staff', debounced],
    queryFn: () => staffApi.list({ page: 1, limit: 8, search: debounced }),
    enabled: open && canStaff && debounced.length >= 1,
    meta: { silent: true },
  })

  const usersQuery = useQuery({
    queryKey: ['global-search', 'users', debounced],
    queryFn: () => usersApi.list({ page: 1, limit: 6, search: debounced }),
    enabled: open && canUsers && debounced.length >= 1,
    meta: { silent: true },
  })

  const studentHits = useMemo<SearchHit[]>(() => {
    if (debounced.length < 1) return []
    return (studentsQuery.data?.items ?? []).map((student) => ({
      key: `student:${student.id}`,
      group: 'Students',
      label: student.full_name,
      hint: [student.admission_no, student.class?.name, student.section?.name]
        .filter(Boolean)
        .join(' · '),
      icon: GraduationCap,
      onSelect: () => {
        setOpen(false)
        void navigate({
          to: '/students/$studentId',
          params: { studentId: String(student.id) },
          search: { tab: 'profile' },
        })
      },
    }))
  }, [debounced.length, studentsQuery.data, navigate, setOpen])

  const staffHits = useMemo<SearchHit[]>(() => {
    if (debounced.length < 1) return []
    return (staffQuery.data?.items ?? []).map((member) => ({
      key: `staff:${member.id}`,
      group: 'Staff',
      label: member.name,
      hint: [member.employee_no, member.designation].filter(Boolean).join(' · '),
      icon: UsersRound,
      onSelect: () => {
        setOpen(false)
        void navigate({
          to: '/staff/$staffId',
          params: { staffId: String(member.id) },
          search: { tab: 'profile' },
        })
      },
    }))
  }, [debounced.length, staffQuery.data, navigate, setOpen])

  const userHits = useMemo<SearchHit[]>(() => {
    if (debounced.length < 1) return []
    return (usersQuery.data?.items ?? []).map((user) => ({
      key: `user:${user.id}`,
      group: 'Users',
      label: user.name,
      hint: [user.mobile, user.roles.map((r) => r.name).join(', ')].filter(Boolean).join(' · '),
      icon: ShieldCheck,
      onSelect: () => {
        setOpen(false)
        void navigate({
          to: '/users',
          search: { page: 1, search: user.mobile || user.name },
        })
      },
    }))
  }, [debounced.length, usersQuery.data, navigate, setOpen])

  const allHits = useMemo(
    () => [...pageHits, ...studentHits, ...staffHits, ...userHits],
    [pageHits, studentHits, staffHits, userHits]
  )

  const clampedActive = allHits.length ? Math.min(active, allHits.length - 1) : 0

  useEffect(() => {
    if (!open) return
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${clampedActive}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [clampedActive, open])

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((i) => Math.min(allHits.length - 1, i + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (event.key === 'Enter' && allHits[clampedActive]) {
      event.preventDefault()
      allHits[clampedActive].onSelect()
    }
  }

  const loading =
    debounced.length >= 1 &&
    (studentsQuery.isFetching || staffQuery.isFetching || usersQuery.isFetching)

  let runningIndex = 0
  const groups: { title: string; hits: SearchHit[] }[] = [
    { title: 'Pages & modules', hits: pageHits },
    { title: 'Students', hits: studentHits },
    { title: 'Staff', hits: staffHits },
    { title: 'Users & access', hits: userHits },
  ].filter((g) => g.hits.length > 0)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent hideClose className='gap-0 overflow-hidden p-0 sm:max-w-2xl'>
        <DialogTitle className='sr-only'>Open search</DialogTitle>
        <DialogDescription className='sr-only'>
          Search pages, modules, students, staff, and users
        </DialogDescription>
        <div className='flex items-center gap-2.5 border-b px-4'>
          <Search className='size-4 shrink-0 text-muted-foreground' />
          <input
            type='text'
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            placeholder='Search anything: pages, students, staff, users…'
            aria-label='Search pages, students, staff, or users'
            className='h-12 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground'
          />
          <kbd className='hidden rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground sm:inline-block'>
            ESC
          </kbd>
        </div>
        <div ref={listRef} className='max-h-[65dvh] overflow-y-auto p-2'>
          {groups.length === 0 ? (
            <p className='px-3 py-8 text-center text-sm text-muted-foreground'>
              {loading ? 'Searching…' : 'No matching pages, students, staff, or users found.'}
            </p>
          ) : (
            <div className='grid gap-3'>
              {groups.map((group) => (
                <div key={group.title} className='grid gap-1'>
                  <div className='px-2.5 py-1 text-[11px] font-bold tracking-wider text-muted-foreground uppercase'>
                    {group.title}
                  </div>
                  {group.hits.map((hit) => {
                    const index = runningIndex++
                    const isSelected = index === clampedActive
                    const Icon = hit.icon
                    return (
                      <button
                        key={hit.key}
                        type='button'
                        data-index={index}
                        onMouseMove={() => setActive(index)}
                        onClick={hit.onSelect}
                        className={cn(
                          'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                          isSelected ? 'bg-muted text-foreground' : 'text-foreground/90 hover:bg-muted/60'
                        )}
                      >
                        <Icon className='size-4 shrink-0 text-muted-foreground' />
                        <span className='truncate font-medium'>{hit.label}</span>
                        {hit.hint && (
                          <span className='ml-auto shrink-0 truncate text-xs text-muted-foreground'>
                            {hit.hint}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
