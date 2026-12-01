import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { FeedbackInsights } from '../api-people'
import { FEEDBACK_CATEGORY, RATING_VALUES } from '../labels-people'
import { RatingStars } from './feedback-rating'

export function FeedbackRatingPanel({
  data,
  rating,
  onRating,
}: {
  data: FeedbackInsights | undefined
  rating: number | undefined
  onRating: (rating: number | undefined) => void
}) {
  const distribution = data?.rating_distribution
  const counts = RATING_VALUES.map((value) => distribution?.[String(value) as '1'] ?? 0)
  const top = Math.max(...counts, 1)
  return (
    <div className='grid gap-4 lg:grid-cols-2'>
      <Card className='gap-3'>
        <CardHeader className='pb-0'>
          <div className='grid gap-0.5'>
            <CardTitle>Ratings</CardTitle>
            <CardDescription>
              {data?.average_rating ? `Average ${data.average_rating} out of 5` : 'No ratings yet'}
            </CardDescription>
          </div>
        </CardHeader>
        <ul className='grid gap-1 px-5 pb-5'>
          {RATING_VALUES.map((value, index) => {
            const active = rating === value
            return (
              <li key={value}>
                <button
                  type='button'
                  aria-pressed={active}
                  onClick={() => onRating(active ? undefined : value)}
                  className={cn(
                    'grid w-full grid-cols-[6rem_minmax(0,1fr)_2rem] items-center gap-3 rounded-md px-2 py-1 text-left outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40',
                    active && 'bg-primary/10'
                  )}
                >
                  <RatingStars value={value} />
                  <span className='h-2 overflow-hidden rounded-full bg-muted'>
                    <span
                      className='block h-full rounded-full bg-warning'
                      style={{ width: `${(counts[index] / top) * 100}%` }}
                    />
                  </span>
                  <span className='tabular text-right text-xs font-semibold'>{counts[index]}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </Card>
      <Card className='gap-3'>
        <CardHeader className='pb-0'>
          <div className='grid gap-0.5'>
            <CardTitle>Top categories</CardTitle>
            <CardDescription>Where most feedback and complaints land</CardDescription>
          </div>
        </CardHeader>
        <ul className='grid gap-2 px-5 pb-5'>
          {(data?.top_categories ?? []).length === 0 && (
            <li className='text-sm text-muted-foreground'>Nothing logged yet.</li>
          )}
          {(data?.top_categories ?? []).map((item) => (
            <li key={item.key} className='flex items-center justify-between gap-3 text-sm'>
              <span className='font-medium'>
                {FEEDBACK_CATEGORY[item.key as keyof typeof FEEDBACK_CATEGORY] ?? item.key}
              </span>
              <span className='tabular font-semibold'>{item.count}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
