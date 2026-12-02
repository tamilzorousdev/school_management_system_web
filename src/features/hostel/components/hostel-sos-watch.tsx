import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowRight, Siren, Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  askNotificationPermission,
  showSosNotification,
  unlockSosSound,
  useSosAlarm,
  useSosSoundUnlock,
} from '@/features/alerts/sos-alarm'
import { can, useMe } from '@/features/auth/api'
import { useNow } from '@/hooks/use-now'
import { timeAgo } from '@/lib/format'
import { useActiveSos, type Sos } from '../api-safety'

interface Sound {
  muted: boolean
  blocked: boolean
  toggle: () => void
}

export function HostelSosWatch() {
  const me = useMe().data
  if (!can(me, 'hostel.view')) return null
  return <HostelSosBanner />
}

function HostelSosBanner() {
  const navigate = useNavigate()
  const active = useActiveSos(undefined, true)
  const items = active.data ?? []
  const ringing = items.filter((sos) => sos.status === 'open' && !sos.is_drill)
  const key = ringing
    .map((sos) => sos.id)
    .sort()
    .join(',')
  const [mutedFor, setMutedFor] = useState<string | null>(null)
  const muted = mutedFor === key
  const known = useRef<Set<number> | null>(null)

  useSosSoundUnlock()
  const { blocked } = useSosAlarm(ringing.length > 0 && !muted)

  useEffect(() => {
    askNotificationPermission()
  }, [])

  useEffect(() => {
    if (!active.data) return
    const seen = known.current
    known.current = new Set(active.data.map((sos) => sos.id))
    if (!seen) return
    for (const sos of active.data) {
      if (seen.has(sos.id)) continue
      showSosNotification(
        `${sos.is_drill ? 'Hostel drill' : 'Hostel SOS'} · ${sos.hostel_name}`,
        sos.message,
        `hostel-sos-${sos.id}`,
        () =>
          void navigate({ to: '/hostel/safety', search: { tab: 'alerts', page: 1, sos: sos.id } })
      )
    }
  }, [active.data, navigate])

  if (!items.length) return null

  const toggle = () => {
    if (blocked) {
      unlockSosSound()
      return
    }
    setMutedFor(muted ? null : key)
  }
  const firstRinging = ringing[0]?.id

  return (
    <div className='mx-auto w-full max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-8'>
      <section
        role='alert'
        aria-live='assertive'
        aria-label='Active hostel emergency'
        className='grid gap-2'
      >
        {items.map((sos) => (
          <HostelSosRow
            key={sos.id}
            sos={sos}
            sound={sos.id === firstRinging ? { muted, blocked, toggle } : undefined}
          />
        ))}
      </section>
    </div>
  )
}

function HostelSosRow({ sos, sound }: { sos: Sos; sound?: Sound }) {
  const now = useNow(15_000)
  const who = sos.student ? ` · ${sos.student.name}` : ''
  return (
    <div className='flex flex-col gap-3 rounded-xl border-2 border-destructive bg-destructive p-4 text-destructive-foreground shadow-lg ring-4 ring-destructive/25 md:flex-row md:items-center'>
      <span className='relative grid size-11 shrink-0 place-items-center rounded-full bg-white/20'>
        <span className='absolute inset-0 animate-ping rounded-full bg-white/40 motion-reduce:hidden' />
        <Siren className='relative size-6' />
      </span>
      <div className='grid min-w-0 flex-1 gap-0.5'>
        <p className='text-base font-extrabold tracking-wide uppercase'>
          {sos.is_drill ? 'Hostel drill' : 'Hostel SOS'} · {sos.kind.replace(/_/g, ' ')}
        </p>
        <p className='font-semibold break-words'>{sos.message}</p>
        <p className='text-sm break-words opacity-90'>
          {sos.hostel_name}
          {who} · {timeAgo(sos.created_at, now)}
          {sos.raised_by_name ? ` · raised by ${sos.raised_by_name}` : ''} · {sos.counts.unmarked}{' '}
          of {sos.counts.total} not yet marked
        </p>
      </div>
      <div className='flex flex-wrap gap-2'>
        {sound && (
          <Button
            size='sm'
            variant='secondary'
            onClick={sound.toggle}
            aria-label={
              sound.blocked
                ? 'Turn the alarm sound on (the browser blocked it)'
                : sound.muted
                  ? 'Turn the alarm sound on'
                  : 'Mute the alarm sound'
            }
          >
            {sound.blocked || sound.muted ? <VolumeX /> : <Volume2 />}
            {sound.blocked ? 'Turn on sound' : sound.muted ? 'Sound off' : 'Mute'}
          </Button>
        )}
        <Button asChild size='sm' variant='secondary'>
          <Link to='/hostel/safety' search={{ tab: 'alerts', page: 1, sos: sos.id }}>
            Open headcount
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </div>
  )
}
