import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

export function RatingStars({ value }: { value: number | null }) {
  if (!value) return <span className='text-xs text-muted-foreground'>No rating</span>
  return (
    <span className='inline-flex items-center gap-0.5' title={`${value} out of 5`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className={cn(
            'size-3.5',
            index < value ? 'fill-warning text-warning' : 'text-muted-foreground/40'
          )}
        />
      ))}
      <span className='sr-only'>{value} out of 5</span>
    </span>
  )
}

export function RatingPicker({
  value,
  onChange,
  invalid,
}: {
  value: number | null
  onChange: (value: number) => void
  invalid?: boolean
}) {
  return (
    <div
      role='radiogroup'
      aria-label='Rating'
      className={cn('flex gap-1', invalid && 'rounded-md ring-2 ring-destructive/40')}
    >
      {[1, 2, 3, 4, 5].map((rating) => (
        <button
          key={rating}
          type='button'
          role='radio'
          aria-checked={value === rating}
          aria-label={`${rating} out of 5`}
          onClick={() => onChange(rating)}
          className='rounded-md p-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40'
        >
          <Star
            className={cn(
              'size-6',
              value !== null && rating <= value
                ? 'fill-warning text-warning'
                : 'text-muted-foreground/40'
            )}
          />
        </button>
      ))}
    </div>
  )
}
