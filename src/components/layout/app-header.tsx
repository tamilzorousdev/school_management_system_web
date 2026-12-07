import { useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { Compass, Menu, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NAV_GROUPS, currentNav, type NavPath } from '@/config/nav'
import { can, type Me } from '@/features/auth/api'
import { AppTourDialog } from './app-tour-dialog'
import { GlobalSearch } from './global-search'
import { NotificationBell } from './notification-bell'
import { UserMenu } from './user-menu'

interface AppHeaderProps {
  me: Me
  onOpenMobile: () => void
}

function groupLandingTo(groupLabel: string, me: Me, fallbackTo: NavPath): NavPath {
  const group = NAV_GROUPS.find((g) => g.label === groupLabel)
  if (!group) return fallbackTo
  const firstPermitted = group.items.find(
    (item) =>
      !item.under &&
      (can(me, item.permission) ||
        (item.to === '/parent-preview' && me.apps.includes('parent')) ||
        (item.to === '/teacher-preview' && me.apps.includes('staff')) ||
        (item.to === '/exams' && me.apps.includes('staff')))
  )
  return firstPermitted?.to ?? group.items[0]?.to ?? fallbackTo
}

export function AppHeader({ me, onOpenMobile }: AppHeaderProps) {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const [tourOpen, setTourOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const current = currentNav(pathname)
  const groupTo = groupLandingTo(current.group, me, current.item.under ?? current.item.to)

  return (
    <header className='sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:px-6'>
      <Button
        variant='ghost'
        size='icon'
        onClick={onOpenMobile}
        className='md:hidden'
        aria-label='Open menu'
      >
        <Menu />
      </Button>

      <nav aria-label='Breadcrumb' className='flex min-w-0 shrink-0 items-center gap-2 text-sm'>
        <Link
          to={groupTo}
          className='hidden text-muted-foreground transition-colors hover:text-foreground lg:inline'
        >
          {current.group}
        </Link>
        <span className='hidden text-muted-foreground/60 lg:inline'>/</span>
        <Link
          to={current.item.to}
          className='truncate font-bold text-foreground transition-colors hover:text-primary'
        >
          {current.item.label}
        </Link>
      </nav>

      <div className='hidden flex-1 justify-center px-4 sm:flex'>
        <button
          type='button'
          onClick={() => setSearchOpen(true)}
          className='flex h-9 w-full max-w-md items-center justify-between gap-3 rounded-lg border border-input bg-muted/40 px-3.5 text-sm text-muted-foreground shadow-2xs transition-colors hover:bg-muted/70 hover:text-foreground lg:max-w-xl'
        >
          <span className='flex min-w-0 items-center gap-2'>
            <Search className='size-4 shrink-0' />
            <span className='truncate'>Search pages, students, staff, users…</span>
          </span>
          <kbd className='shrink-0 rounded border bg-background px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground'>
            Ctrl K
          </kbd>
        </button>
      </div>

      <div className='ml-auto flex shrink-0 items-center gap-1 sm:ml-0'>
        <Button
          variant='ghost'
          size='icon'
          onClick={() => setSearchOpen(true)}
          aria-label='Search'
          title='Search (Ctrl+K)'
          className='text-muted-foreground sm:hidden'
        >
          <Search />
        </Button>
        <Button
          variant='outline'
          size='sm'
          onClick={() => setTourOpen(true)}
          className='hidden gap-1.5 border-primary/25 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary sm:inline-flex'
        >
          <Compass className='size-3.5' />
          App tour
        </Button>
        <Button
          variant='ghost'
          size='icon'
          onClick={() => setTourOpen(true)}
          aria-label='App tour'
          title='App tour'
          className='text-primary sm:hidden'
        >
          <Compass className='size-4' />
        </Button>
        <NotificationBell />
        <UserMenu me={me} />
      </div>
      <AppTourDialog open={tourOpen} onOpenChange={setTourOpen} me={me} />
      <GlobalSearch me={me} open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  )
}
