import type { BadgeTone } from '@/components/ui/badge'
import type {
  AchievementCategory,
  AchievementLevel,
  AchievementResult,
  EventScope,
  Participation,
  VenueType,
} from './records-api'

const CATEGORY_KNOWN_LABELS: Record<string, string> = {
  academic: 'Academic',
  sports: 'Sports',
  arts: 'Arts',
  cultural: 'Cultural',
  competition: 'Competition',
  leadership: 'Leadership',
  other: 'Other',
}

export const categoryLabel = (value: AchievementCategory) => CATEGORY_KNOWN_LABELS[value] ?? value

const LEVEL_KNOWN_LABELS: Record<string, string> = {
  class: 'Class',
  school: 'School',
  zone: 'Zone',
  district: 'District',
  state: 'State',
  national: 'National',
  international: 'International',
}

const LEVEL_KNOWN_TONE: Record<string, BadgeTone> = {
  class: 'neutral',
  school: 'neutral',
  zone: 'info',
  district: 'info',
  state: 'success',
  national: 'success',
  international: 'success',
}

export const levelLabel = (value: AchievementLevel) => LEVEL_KNOWN_LABELS[value] ?? value
export const levelTone = (value: AchievementLevel): BadgeTone => LEVEL_KNOWN_TONE[value] ?? 'neutral'

const RESULT_KNOWN_LABELS: Record<string, string> = {
  winner: 'Winner',
  runner_up: 'Runner-up',
  third_place: 'Third place',
  participated: 'Took part, no win',
}

const RESULT_KNOWN_TONE: Record<string, BadgeTone> = {
  winner: 'success',
  runner_up: 'info',
  third_place: 'warning',
  participated: 'neutral',
}

export const resultLabel = (value: AchievementResult) => RESULT_KNOWN_LABELS[value] ?? value
export const resultTone = (value: AchievementResult): BadgeTone => RESULT_KNOWN_TONE[value] ?? 'neutral'

const SCOPE_KNOWN_LABELS: Record<string, string> = {
  sports_day: 'Sports day',
  in_school: 'In school',
  inter_school: 'Inter-school',
  out_of_school: 'Outside school',
}

export const scopeLabel = (value: EventScope) => SCOPE_KNOWN_LABELS[value] ?? value

export const VENUE_LABELS: Record<VenueType, string> = {
  indoor: 'Indoor',
  outdoor: 'Outdoor',
}

export const PARTICIPATION_LABELS: Record<Participation, string> = {
  individual: 'Individual',
  team: 'Team',
}

export const optionsOf = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }))
