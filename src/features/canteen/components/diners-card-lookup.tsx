import { useState, type FormEvent } from 'react'
import { ScanLine } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toApiError } from '@/lib/api/errors'
import { useCardLookup, type DinerDetail } from '../api-sales'
import { CARD_STATUS, errorMessage, money, personLine } from '../labels-sales'

export function DinersCardLookup({ onOpen }: { onOpen: (diner: DinerDetail) => void }) {
  const [text, setText] = useState('')
  const [cardNo, setCardNo] = useState('')
  const lookup = useCardLookup(cardNo)
  const diner = lookup.data
  const failure = lookup.isError ? toApiError(lookup.error) : null

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setCardNo(text.trim().toUpperCase())
  }

  return (
    <Card className='gap-3 p-4'>
      <form onSubmit={submit} className='flex flex-wrap items-center gap-2'>
        <div className='relative min-w-0 flex-1 sm:max-w-xs'>
          <ScanLine className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
          <Input
            aria-label='Meal card number'
            placeholder='Look up a card number'
            value={text}
            onChange={(event) => setText(event.target.value)}
            className='pl-9'
          />
        </div>
        <Button
          type='submit'
          variant='secondary'
          loading={lookup.isFetching}
          disabled={!text.trim()}
        >
          Look up
        </Button>
      </form>
      {failure && (
        <p role='alert' className='text-sm font-medium text-destructive'>
          {errorMessage(lookup.error)}
        </p>
      )}
      {diner && !failure && (
        <button
          type='button'
          onClick={() => onOpen(diner)}
          className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 px-3 py-2 text-left outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40'
        >
          <span className='grid min-w-0'>
            <span className='truncate text-sm font-semibold'>{diner.person.name}</span>
            <span className='truncate text-xs text-muted-foreground'>
              {diner.card_no} · {personLine(diner.person)}
            </span>
          </span>
          <span className='flex items-center gap-2'>
            <Badge tone={CARD_STATUS[diner.card_status].tone}>
              {CARD_STATUS[diner.card_status].label}
            </Badge>
            <span className='tabular text-sm font-extrabold'>{money(diner.wallet_balance)}</span>
          </span>
        </button>
      )}
    </Card>
  )
}
