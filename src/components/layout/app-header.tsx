import { useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { Compass, Keyboard, Menu } from 'lucide-react'
import { useShortcutHelp } from '@/components/shortcuts/shortcut-context'
import { Kbd } from '@/components/shortcuts/kbd'
import { Button } from '@/components/ui/button'
import { NAV_GROUPS, currentNav, type NavPath } from '@/config/nav'
import { can, type Me } from '@/features/auth/api'
import { AppTourDialog } from './app-tour-dialog'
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
  const { setHelpOpen } = useShortcutHelp()
  const [tourOpen, setTourOpen] = useState(false)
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

      <nav aria-label='Breadcrumb' className='flex min-w-0 items-center gap-2 text-sm'>
        <Link
          to={groupTo}
          className='hidden text-muted-foreground transition-colors hover:text-foreground sm:inline'
        >
          {current.group}
        </Link>
        <span className='hidden text-muted-foreground/60 sm:inline'>/</span>
        <Link
          to={current.item.to}
          className='truncate font-bold text-foreground transition-colors hover:text-primary'
        >
          {current.item.label}
        </Link>
      </nav>

      <div className='ml-auto flex items-center gap-1'>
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
        <Button
          variant='ghost'
          size='sm'
          onClick={() => setHelpOpen(true)}
          aria-label='Keyboard shortcuts'
          className='hidden gap-2 sm:inline-flex'
        >
          <Keyboard />
          <Kbd id='app.help' />
        </Button>
        <NotificationBell />
        <UserMenu me={me} />
      </div>
      <AppTourDialog open={tourOpen} onOpenChange={setTourOpen} me={me} />
    </header>
  )
}
