import type { ComponentProps } from 'react'
import { Link } from '@tanstack/react-router'
import { StatCard } from '@/components/common/display'

export function DashboardKpiCard({
  to,
  ...props
}: ComponentProps<typeof StatCard> & { to: string }) {
  return (
    <Link
      to={to as '/'}
      className='grid rounded-xl text-left transition-shadow outline-none hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/40'
    >
      <StatCard {...props} />
    </Link>
  )
}
