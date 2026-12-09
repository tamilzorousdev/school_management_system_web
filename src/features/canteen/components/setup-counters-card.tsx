import { useState } from 'react'
import { Store } from 'lucide-react'
import { EditIcon, PlusIcon, TrashIcon } from '@/components/common/icon'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState, ErrorState } from '@/components/common/display'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { canteenMenuApi, useCanteenMenuMutation, useCounters, type Counter } from '../api-menu'
import { SetupCounterModal } from './setup-counter-modal'

export function SetupCountersCard({ canManage }: { canManage: boolean }) {
  const counters = useCounters({ limit: 100, sort: 'name', order: 'asc' })
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Counter | null>(null)
  const [deleting, setDeleting] = useState<Counter | null>(null)
  const update = useCanteenMenuMutation(({ id, active }: { id: number; active: boolean }) =>
    canteenMenuApi.updateCounter(id, { active })
  )
  const remove = useCanteenMenuMutation(canteenMenuApi.deleteCounter)
  const rows = counters.data?.items ?? []

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (row: Counter) => {
    setEditing(row)
    setFormOpen(true)
  }

  const flip = async (row: Counter, active: boolean) => {
    try {
      await update.mutateAsync({ id: row.id, active })
      alerts.success(active ? `${row.name} activated` : `${row.name} deactivated`)
    } catch (error) {
      alerts.error(toApiError(error).message)
    }
  }

  return (
    <Card className='overflow-hidden'>
      <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
        <div className='grid gap-0.5'>
          <h2 className='font-bold'>Counters</h2>
          <p className='text-xs text-muted-foreground'>Serving points where orders are billed.</p>
        </div>
        {canManage && (
          <Button variant='primary' onClick={openCreate}>
            <PlusIcon />
            Add counter
          </Button>
        )}
      </div>
      {counters.isError ? (
        <ErrorState message={counters.error.message} onRetry={() => counters.refetch()} />
      ) : counters.isPending ? (
        <div className='grid gap-2 p-4'>
          <Skeleton className='h-12' />
          <Skeleton className='h-12' />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Store}
          title='No counters yet'
          description='Add the counters where food is served.'
          action={
            canManage && (
              <Button variant='primary' onClick={openCreate}>
                <PlusIcon />
                Add counter
              </Button>
            )
          }
        />
      ) : (
        <ul className='divide-y'>
          {rows.map((row) => (
            <li
              key={row.id}
              className='flex flex-wrap items-center justify-between gap-3 px-4 py-3'
            >
              <div className='grid min-w-0 gap-0.5'>
                <span className='flex items-center gap-2'>
                  <span className='truncate text-sm font-semibold'>{row.name}</span>
                  {!row.active && <Badge tone='neutral'>Inactive</Badge>}
                </span>
                {row.description && (
                  <span className='truncate text-xs text-muted-foreground'>{row.description}</span>
                )}
              </div>
              <div className='flex items-center gap-2'>
                <Switch
                  checked={row.active}
                  disabled={!canManage || update.isPending}
                  aria-label={`${row.name} active`}
                  onCheckedChange={(next) => void flip(row, next)}
                />
                {canManage && (
                  <>
                    <Button
                      size='icon-sm'
                      variant='outline'
                      aria-label={`Edit ${row.name}`}
                      title='Edit counter'
                      onClick={() => openEdit(row)}
                    >
                      <EditIcon />
                    </Button>
                    <Button
                      size='icon-sm'
                      variant='outline'
                      aria-label={`Delete ${row.name}`}
                      title='Delete counter'
                      className='text-destructive hover:bg-destructive/10 hover:text-destructive'
                      onClick={() => setDeleting(row)}
                    >
                      <TrashIcon />
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <SetupCounterModal open={formOpen} onOpenChange={setFormOpen} item={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'counter'}?`}
        description='Past orders keep their counter. Consider deactivating it instead.'
        confirmText='Delete counter'
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          if (!deleting) return
          try {
            await remove.mutateAsync(deleting.id)
            alerts.success('Counter deleted')
          } catch (error) {
            alerts.error(toApiError(error).message)
          }
          setDeleting(null)
        }}
      />
    </Card>
  )
}
