import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { EditIcon, PlusIcon, TrashIcon } from '@/components/common/icon'
import { z } from 'zod'
import { AppModal } from '@/components/common/app-modal'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { FormField } from '@/components/common/form-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import {
  canteenSupplyApi,
  useSupplyMutation,
  useTables,
  type CanteenTable,
  type TableInput,
} from '../api-supply'
import { blankToNull, mapApiError } from '../labels-supply'
import { FormAlert } from './supply-shared'

const FORM_ID = 'canteen-table-form'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter the table name').max(40, 'Keep it under 40 characters'),
  area: z.string().trim().max(60, 'Keep it under 60 characters'),
  seats: z
    .string()
    .trim()
    .refine(
      (value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 50,
      'Enter 1 to 50'
    ),
  active: z.boolean(),
})

type FormValues = z.infer<typeof schema>

export function TablesSetupModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const tables = useTables({ limit: 100, sort: 'name', order: 'asc' }, open)
  const [editing, setEditing] = useState<CanteenTable | 'new' | null>(null)
  const [deleting, setDeleting] = useState<CanteenTable | null>(null)
  const remove = useSupplyMutation((id: number) => canteenSupplyApi.deleteTable(id))

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await remove.mutateAsync(deleting.id)
      alerts.success('Table deleted')
    } catch (error) {
      const apiError = toApiError(error)
      alerts.error(
        apiError.code === 'TABLE_IN_USE'
          ? 'This table has active bookings. Cancel them first.'
          : apiError.message
      )
    }
    setDeleting(null)
  }

  const close = (next: boolean) => {
    if (!next) setEditing(null)
    onOpenChange(next)
  }

  return (
    <AppModal
      open={open}
      onOpenChange={close}
      title='Table setup'
      description='Tables and seats of the dining hall.'
      size='lg'
      footer={
        <div className='flex justify-end'>
          <Button variant='secondary' onClick={() => close(false)}>
            Close
          </Button>
        </div>
      }
    >
      {open && (
        <div className='grid gap-4'>
          {editing ? (
            <TableForm
              key={editing === 'new' ? 'new' : editing.id}
              table={editing === 'new' ? null : editing}
              onDone={() => setEditing(null)}
            />
          ) : (
            <Button className='justify-self-start' size='sm' onClick={() => setEditing('new')}>
              <PlusIcon />
              Add table
            </Button>
          )}
          <ul className='grid max-h-[40vh] gap-2 overflow-y-auto'>
            {(tables.data?.items ?? []).map((table) => (
              <li
                key={table.id}
                className='flex items-center justify-between gap-2 rounded-md border px-3 py-2'
              >
                <span className='grid min-w-0'>
                  <span className='truncate font-bold'>{table.name}</span>
                  <span className='truncate text-xs text-muted-foreground'>
                    {table.area ?? 'No area'} · {table.seats} seats
                  </span>
                </span>
                <span className='flex shrink-0 items-center gap-1'>
                  {!table.active && <Badge>Inactive</Badge>}
                  <IconButton
                    icon={<EditIcon />}
                    aria-label={`Edit ${table.name}`}
                    tooltip='Edit'
                    onClick={() => setEditing(table)}
                  />
                  <IconButton
                    icon={<TrashIcon />}
                    aria-label={`Delete ${table.name}`}
                    tooltip='Delete'
                    className='text-destructive hover:bg-destructive/10 hover:text-destructive'
                    onClick={() => setDeleting(table)}
                  />
                </span>
              </li>
            ))}
            {tables.data && !tables.data.items.length && (
              <li className='rounded-md border border-dashed px-3 py-6 text-center text-sm text-muted-foreground'>
                No tables yet.
              </li>
            )}
          </ul>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(next) => !next && setDeleting(null)}
        title='Delete table'
        description={`Delete ${deleting?.name ?? 'this table'}?`}
        confirmText='Delete'
        destructive
        loading={remove.isPending}
        onConfirm={() => void confirmDelete()}
      />
    </AppModal>
  )
}

function TableForm({ table, onDone }: { table: CanteenTable | null; onDone: () => void }) {
  const save = useSupplyMutation((input: TableInput) =>
    table ? canteenSupplyApi.updateTable(table.id, input) : canteenSupplyApi.createTable(input)
  )
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: table?.name ?? '',
      area: table?.area ?? '',
      seats: String(table?.seats ?? 4),
      active: table?.active ?? true,
    },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        name: values.name,
        area: blankToNull(values.area),
        seats: Number(values.seats),
        active: values.active,
      })
      alerts.success(table ? 'Table saved' : 'Table added')
      onDone()
    } catch (error) {
      mapApiError(error, setError, ['name', 'area', 'seats'], { TABLE_EXISTS: 'name' })
    }
  })

  return (
    <form
      id={FORM_ID}
      onSubmit={submit}
      noValidate
      className='grid gap-3 rounded-md border bg-muted/30 p-3'
    >
      <FormAlert message={errors.root?.message} />
      <div className='grid gap-3 sm:grid-cols-3'>
        <FormField id='table-name' label='Name' required error={errors.name?.message}>
          <Input
            id='table-name'
            autoFocus
            autoComplete='off'
            placeholder='T1'
            aria-invalid={Boolean(errors.name)}
            {...register('name')}
          />
        </FormField>
        <FormField id='table-area' label='Area' error={errors.area?.message}>
          <Input
            id='table-area'
            autoComplete='off'
            placeholder='Main hall'
            aria-invalid={Boolean(errors.area)}
            {...register('area')}
          />
        </FormField>
        <FormField id='table-seats' label='Seats' required error={errors.seats?.message}>
          <Input
            id='table-seats'
            inputMode='numeric'
            aria-invalid={Boolean(errors.seats)}
            {...register('seats')}
          />
        </FormField>
      </div>
      <Controller
        control={control}
        name='active'
        render={({ field }) => (
          <div className='flex items-center justify-between gap-3 rounded-md border bg-card px-3 py-2'>
            <label htmlFor='table-active' className='text-sm font-semibold'>
              In use
            </label>
            <Switch id='table-active' checked={field.value} onCheckedChange={field.onChange} />
          </div>
        )}
      />
      <div className='flex justify-end gap-2'>
        <Button type='button' variant='secondary' size='sm' onClick={onDone}>
          Cancel
        </Button>
        <Button type='submit' size='sm' loading={save.isPending}>
          {table ? 'Save table' : 'Add table'}
        </Button>
      </div>
    </form>
  )
}
