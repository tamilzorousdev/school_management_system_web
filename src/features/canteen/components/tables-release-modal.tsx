import { useState } from 'react'
import { AppModal } from '@/components/common/app-modal'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { canteenSupplyApi, useSupplyMutation, type TableBooking } from '../api-supply'

export function ReleaseModal({
  booking,
  onClose,
}: {
  booking: TableBooking | null
  onClose: () => void
}) {
  const [cleaning, setCleaning] = useState(true)
  const release = useSupplyMutation((id: number) => canteenSupplyApi.release(id, cleaning))

  const confirm = async () => {
    if (!booking) return
    try {
      await release.mutateAsync(booking.id)
      alerts.success('Table released')
      onClose()
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
  }

  return (
    <AppModal
      open={Boolean(booking)}
      onOpenChange={(open) => !open && onClose()}
      title='Release table'
      description={booking ? `${booking.table_name} is free for the next guests.` : ''}
      size='sm'
      loading={release.isPending}
      footer={
        <div className='flex justify-end gap-2'>
          <Button variant='secondary' onClick={onClose} disabled={release.isPending}>
            Cancel
          </Button>
          <Button variant='primary' onClick={() => void confirm()} loading={release.isPending}>
            Release
          </Button>
        </div>
      }
    >
      <div className='flex items-center justify-between gap-3 rounded-md border px-3 py-2'>
        <label htmlFor='release-cleaning' className='text-sm font-semibold'>
          Needs cleaning first
        </label>
        <Switch id='release-cleaning' checked={cleaning} onCheckedChange={setCleaning} />
      </div>
    </AppModal>
  )
}
