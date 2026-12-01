import type { BadgeTone } from '@/components/ui/badge'
import type { AbsentPeriod, CombinedInto, MergeGroup, SubstitutionStatus } from './api'

export const reasonTone = (reason: string): BadgeTone =>
  reason.toLowerCase() === 'absent' ? 'danger' : 'info'

export const periodTime = (period: Pick<AbsentPeriod, 'start_time' | 'end_time'>) =>
  `${period.start_time}–${period.end_time}`

export const periodSummary = (period: AbsentPeriod) =>
  [
    `Period ${period.period_no}`,
    periodTime(period),
    period.section.name,
    period.subject.name,
    period.room,
  ]
    .filter(Boolean)
    .join(' · ')

export const SUBSTITUTION_STATUS: Record<SubstitutionStatus, { label: string; tone: BadgeTone }> = {
  assigned: { label: 'Waiting', tone: 'neutral' },
  accepted: { label: 'Accepted', tone: 'success' },
  declined: { label: 'Declined', tone: 'danger' },
}

export const isCovered = (period: Pick<AbsentPeriod, 'substitution_id' | 'status'>) =>
  Boolean(period.substitution_id) && period.status !== 'declined'

export const declinedText = (period: Pick<AbsentPeriod, 'declined_by' | 'decline_reason'>) =>
  period.declined_by
    ? `Declined by ${period.declined_by.name}${period.decline_reason ? `: ${period.decline_reason}` : ''}`
    : null

export const GROUP_LABELS: Record<MergeGroup, string> = {
  all: 'Whole class',
  boys: 'Boys',
  girls: 'Girls',
}

export const combinedText = (item: CombinedInto) =>
  `${GROUP_LABELS[item.group]} (${item.students}) → ${item.section.name}${item.teacher ? ` with ${item.teacher.name}` : ''}`

export const countText = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

export const dayOffText = (holiday: string | null) =>
  holiday
    ? `Holiday: ${holiday}. There are no classes to cover on this date.`
    : 'Not a school day. There are no classes to cover on this date.'
