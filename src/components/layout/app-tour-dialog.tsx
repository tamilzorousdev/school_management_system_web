import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowRight,
  BusFront,
  CalendarRange,
  CheckCircle2,
  Compass,
  GraduationCap,
  IndianRupee,
  Keyboard,
  Layers,
  Sparkles,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { NavPath } from '@/config/nav'
import { can, type Me } from '@/features/auth/api'
import { cn } from '@/lib/utils'

interface TourLink {
  label: string
  to: NavPath
  permission?: string
}

interface TourStep {
  id: string
  badge: string
  title: string
  subtitle: string
  icon: LucideIcon
  highlights: { title: string; detail: string }[]
  quickLinks?: TourLink[]
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    badge: 'Getting started',
    title: 'Welcome to Tamilzorous School Console',
    subtitle:
      'Manage students, staff, attendance, fees, transport, canteen, hostel, and daily operations from one unified workspace.',
    icon: Sparkles,
    highlights: [
      {
        title: 'Left Sidebar Navigation',
        detail:
          'All modules are grouped by workflow — Overview, People, Academics, Finance, Operations, Fleet, Canteen, Hostel, and Settings.',
      },
      {
        title: 'Collapsible Sidebar',
        detail:
          'Use the sidebar toggle icon next to the Tamilzorous logo (or press [) anytime to switch between full labels and compact icons.',
      },
      {
        title: 'Clickable Breadcrumbs',
        detail:
          'Click the section name in the top bar (for example, Canteen or Fleet) to jump straight back to that module’s main dashboard.',
      },
    ],
    quickLinks: [{ label: 'Go to Home dashboard', to: '/' }],
  },
  {
    id: 'context',
    badge: 'School & Year',
    title: 'Working School & Academic Year',
    subtitle:
      'Every record — classes, admissions, attendance, exams, and fee plans — is scoped to the active school and academic year.',
    icon: CalendarRange,
    highlights: [
      {
        title: 'Academic Year Switcher',
        detail:
          'Switch between the current year (e.g. 2026-27) and past years from the top of the sidebar to inspect historical records safely.',
      },
      {
        title: 'School Setup',
        detail:
          'Configure classes, sections, subjects, holidays, and school profile under Settings → School setup.',
      },
      {
        title: 'Live Sync',
        detail:
          'Updates from teachers and transport staff in the mobile apps appear automatically in real time.',
      },
    ],
    quickLinks: [{ label: 'Open School setup', to: '/setup', permission: 'schools.view' }],
  },
  {
    id: 'people-academics',
    badge: 'People & Academics',
    title: 'Students, Staff, Attendance & Exams',
    subtitle:
      'Handle the complete student and teacher lifecycle from admission to report cards.',
    icon: GraduationCap,
    highlights: [
      {
        title: 'Students & Staff Directory',
        detail:
          'Add profiles, upload photos, track qualifications, and manage guardians and admissions in one place.',
      },
      {
        title: 'Daily Attendance & Leave',
        detail:
          'Mark or review student and staff attendance, approve leave requests, and use bulk actions at the bottom when selecting rows.',
      },
      {
        title: 'Timetable, Exams & Performance',
        detail:
          'Build class timetables, assign substitutes, enter exam marks, and spot students needing extra support.',
      },
    ],
    quickLinks: [
      { label: 'Students', to: '/students', permission: 'students.view' },
      { label: 'Staff', to: '/staff', permission: 'staff.view' },
      { label: 'Attendance', to: '/attendance', permission: 'attendance.view' },
      { label: 'Exams', to: '/exams', permission: 'exams.view' },
    ],
  },
  {
    id: 'finance',
    badge: 'Finance & Fees',
    title: 'Fee Plans, Dues, Receipts & Payroll',
    subtitle:
      'Set class-wise fee structures, collect payments, issue receipts, and manage staff payroll.',
    icon: IndianRupee,
    highlights: [
      {
        title: 'Class-wise Fee Plans',
        detail:
          'Go to Fees → Fee plans to define fee heads (Tuition, Lab, Books), installment due dates, and rupee amounts per class.',
      },
      {
        title: 'Dues, Concessions & Online Payments',
        detail:
          'Generate student invoices, apply concessions/fines, record cash/UPI payments, and reconcile online transactions.',
      },
      {
        title: 'Accounts & Payroll',
        detail:
          'Track school income/expenses and run monthly staff salary slips from the Finance section.',
      },
    ],
    quickLinks: [
      { label: 'Open Fees', to: '/fees', permission: 'fees.view' },
      { label: 'Payroll', to: '/payroll', permission: 'payroll.view' },
      { label: 'Accounts', to: '/accounts', permission: 'accounts.view' },
    ],
  },
  {
    id: 'campus-ops',
    badge: 'Campus Operations',
    title: 'Library, Canteen, Hostel & Inventory',
    subtitle:
      'Run day-to-day campus facilities with dedicated dashboards and quick workflows.',
    icon: UtensilsCrossed,
    highlights: [
      {
        title: 'Library & Barcode Labels',
        detail:
          'Catalogue books, issue/return loans, and select copies to print barcode labels from the bottom action bar.',
      },
      {
        title: 'Canteen Operations',
        detail:
          'Monitor daily orders, kitchen prep, menu items, stock, and wallet/payment summaries from the Canteen dashboard.',
      },
      {
        title: 'Hostel & Store Inventory',
        detail:
          'Manage hostel rooms, roll call, mess, gate passes, and track school assets and stock.',
      },
    ],
    quickLinks: [
      { label: 'Library', to: '/library', permission: 'library.view' },
      { label: 'Canteen', to: '/canteen', permission: 'canteen.view' },
      { label: 'Hostel', to: '/hostel', permission: 'hostel.view' },
    ],
  },
  {
    id: 'fleet-safety',
    badge: 'Fleet & Safety',
    title: 'School Buses, Live Trips & Gate Safety',
    subtitle:
      'Track every bus route, morning/evening student boarding, and campus visitors.',
    icon: BusFront,
    highlights: [
      {
        title: 'Routes & Bus Passes',
        detail:
          'Set up routes, stops, vehicles, drivers, and student bus passes under Fleet.',
      },
      {
        title: 'Bus Attendance & Mismatches',
        detail:
          'Compare morning pickup and evening drop against the class register to spot mismatches immediately.',
      },
      {
        title: 'Gate Register & SOS Alerts',
        detail:
          'Log visitors and early pickups at the gate and respond to emergency alerts in real time.',
      },
    ],
    quickLinks: [
      { label: 'Transport', to: '/transport', permission: 'transport.view' },
      { label: 'Bus attendance', to: '/transport/bus-attendance', permission: 'transport.view' },
      { label: 'Gate', to: '/gate', permission: 'gate.view' },
    ],
  },
  {
    id: 'tips',
    badge: 'Power Tips',
    title: 'Keyboard Shortcuts & Quick Actions',
    subtitle:
      'Move faster across the console with built-in shortcuts, date typing, and alerts.',
    icon: Keyboard,
    highlights: [
      {
        title: 'Type Dates Directly',
        detail:
          'Every date field lets you type dd-mm-yyyy directly or click the calendar icon to pick a date.',
      },
      {
        title: 'Keyboard Shortcuts',
        detail:
          'Press ? anytime to view all navigation and action shortcuts, or [ to collapse/expand the sidebar.',
      },
      {
        title: 'Notifications & Profile',
        detail:
          'Check the bell icon in the top-right for live alerts and your profile menu to switch light/dark theme.',
      },
    ],
    quickLinks: [{ label: 'Explore Home', to: '/' }],
  },
]

export function AppTourDialog({
  open,
  onOpenChange,
  me,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  me: Me
}) {
  const navigate = useNavigate()
  const [stepIndex, setStepIndex] = useState(0)

  const step = TOUR_STEPS[stepIndex]
  const Icon = step.icon
  const isFirst = stepIndex === 0
  const isLast = stepIndex === TOUR_STEPS.length - 1
  const progress = ((stepIndex + 1) / TOUR_STEPS.length) * 100

  const allowedLinks = (step.quickLinks ?? []).filter(
    (link) => !link.permission || can(me, link.permission)
  )

  const handleClose = (nextOpen: boolean) => {
    onOpenChange(nextOpen)
    if (!nextOpen) {
      setStepIndex(0)
    }
  }

  const jumpTo = (to: NavPath) => {
    handleClose(false)
    void navigate({ to })
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='max-w-2xl overflow-hidden border-0 p-0 shadow-2xl sm:rounded-2xl'>
        {/* Hero Header */}
        <div className='relative bg-gradient-to-br from-[#0B3B24] via-[#115E38] to-[#15804B] px-6 pt-6 pb-5 text-white'>
          <div className='flex items-center justify-between gap-3'>
            <span className='inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide uppercase backdrop-blur-sm'>
              <Compass className='size-3.5' />
              {step.badge}
            </span>
            <span className='text-xs font-medium text-white/80 tabular-nums'>
              Step {stepIndex + 1} of {TOUR_STEPS.length}
            </span>
          </div>

          <div className='mt-4 flex items-start gap-4'>
            <div className='grid size-12 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/15 backdrop-blur-sm'>
              <Icon className='size-6 text-white' />
            </div>
            <div className='min-w-0'>
              <DialogTitle className='text-xl font-extrabold tracking-tight text-white'>
                {step.title}
              </DialogTitle>
              <DialogDescription className='mt-1 text-sm leading-relaxed text-white/85'>
                {step.subtitle}
              </DialogDescription>
            </div>
          </div>

          {/* Progress bar */}
          <div className='mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/20'>
            <div
              className='h-full rounded-full bg-white transition-all duration-300'
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Body */}
        <div className='grid gap-4 bg-card p-6'>
          <div className='grid gap-2.5'>
            {step.highlights.map((item) => (
              <div
                key={item.title}
                className='flex items-start gap-3 rounded-xl border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50'
              >
                <CheckCircle2 className='mt-0.5 size-4 shrink-0 text-primary' />
                <div className='grid gap-0.5'>
                  <span className='text-sm font-semibold text-foreground'>{item.title}</span>
                  <span className='text-xs leading-relaxed text-muted-foreground'>
                    {item.detail}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {allowedLinks.length > 0 && (
            <div className='flex flex-wrap items-center gap-2 rounded-xl border border-dashed bg-muted/20 px-3.5 py-2.5'>
              <span className='inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground'>
                <Layers className='size-3.5' />
                Try it now:
              </span>
              {allowedLinks.map((link) => (
                <button
                  key={link.to}
                  type='button'
                  onClick={() => jumpTo(link.to)}
                  className='inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/15'
                >
                  {link.label}
                  <ArrowRight className='size-3' />
                </button>
              ))}
            </div>
          )}

          {/* Footer Controls */}
          <div className='flex flex-wrap items-center justify-between gap-3 border-t pt-4'>
            <div className='flex items-center gap-1.5'>
              {TOUR_STEPS.map((item, idx) => (
                <button
                  key={item.id}
                  type='button'
                  aria-label={`Go to step ${idx + 1}: ${item.title}`}
                  onClick={() => setStepIndex(idx)}
                  className={cn(
                    'h-2 rounded-full transition-all',
                    idx === stepIndex
                      ? 'w-6 bg-primary'
                      : 'w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                  )}
                />
              ))}
            </div>

            <div className='flex items-center gap-2'>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={() => handleClose(false)}
              >
                {isLast ? 'Close' : 'Skip tour'}
              </Button>
              {!isFirst && (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft className='size-3.5' />
                  Back
                </Button>
              )}
              <Button
                type='button'
                size='sm'
                onClick={() => {
                  if (isLast) handleClose(false)
                  else setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
                }}
              >
                {isLast ? 'Finish tour' : 'Next'}
                {!isLast && <ArrowRight className='size-3.5' />}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
