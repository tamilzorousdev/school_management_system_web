import { useState } from 'react'
import {
  CircleOff,
  UserRoundCheck,
  UserRoundMinus,
  UsersRound,
  UserX,
} from 'lucide-react'
import { EditIcon, PlusIcon, TrashIcon } from '@/components/common/icon'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { DataTable, type Column } from '@/components/common/data-table'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatDate } from '@/lib/format'
import {
  canteenPeopleApi,
  useCanteenPeopleMutation,
  useCanteenStaffInsights,
  useCanteenStaffList,
  type CanteenStaff,
} from '../api-people'
import { labelOptions, money, STAFF_ROLE, STAFF_STATUS, toneOptions } from '../labels-people'
import type { CanteenStaffSearch, CanteenStaffSetSearch } from '../search-staff'
import { StaffFormModal } from './staff-form-modal'

const LIMIT = 20

export function StaffListTab({
  search,
  setSearch,
  canManage,
  onPage,
  onClear,
}: {
  search: CanteenStaffSearch
  setSearch: CanteenStaffSetSearch
  canManage: boolean
  onPage: (page: number) => void
  onClear: () => void
}) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<CanteenStaff | null>(null)
  const [deleting, setDeleting] = useState<CanteenStaff | null>(null)

  const list = useCanteenStaffList({
    page: search.page,
    limit: LIMIT,
    search: search.search,
    role: search.role,
    status: search.status,
    sort: search.sort,
    order: search.order,
  })
  const insights = useCanteenStaffInsights()
  const remove = useCanteenPeopleMutation((id: number) => canteenPeopleApi.staffRemove(id))
  const rows = list.data?.items ?? []
  const data = insights.data

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (staff: CanteenStaff) => {
    if (!canManage) return
    setEditing(staff)
    setFormOpen(true)
  }

  const roleHint = (data?.by_role ?? [])
    .filter((item) => item.count > 0)
    .slice(0, 3)
    .map((item) => `${item.count} ${STAFF_ROLE[item.key as keyof typeof STAFF_ROLE] ?? item.key}`)
    .join(' · ')

  const toggleStatus = (status: CanteenStaff['status']) =>
    setSearch({ status: search.status === status ? undefined : status })

  const cards: Insight[] = [
    {
      key: 'total',
      label: 'All staff',
      value: data?.total ?? 0,
      hint: roleHint || 'Kitchen and counter team',
      icon: UsersRound,
      tone: 'primary',
      active: !search.status && !search.role,
      onClick: () => setSearch({ status: undefined, role: undefined }),
    },
    {
      key: 'active',
      label: 'Active',
      value: data?.active ?? 0,
      hint: 'Marked in daily attendance',
      icon: UserRoundCheck,
      tone: 'success',
      active: search.status === 'active',
      onClick: () => toggleStatus('active'),
    },
    {
      key: 'inactive',
      label: 'Inactive',
      value: data?.inactive ?? 0,
      hint: 'Not on the roster',
      icon: UserRoundMinus,
      tone: 'warning',
      active: search.status === 'inactive',
      onClick: () => toggleStatus('inactive'),
    },
    {
      key: 'left',
      label: 'Left',
      value: data ? Math.max(data.total - data.active - data.inactive, 0) : 0,
      hint: 'History is kept',
      icon: UserX,
      tone: 'neutral',
      active: search.status === 'left',
      onClick: () => toggleStatus('left'),
    },
  ]

  const actions = (staff: CanteenStaff) =>
    canManage && (
      <div className='flex justify-end gap-1.5'>
        <Button
          size='icon-sm'
          variant='outline'
          aria-label={`Edit ${staff.name}`}
          title='Edit'
          onClick={(event) => {
            event.stopPropagation()
            openEdit(staff)
          }}
        >
          <EditIcon />
        </Button>
        <Button
          size='icon-sm'
          variant='outline'
          aria-label={`Remove ${staff.name}`}
          title='Remove'
          className='text-destructive hover:bg-destructive/10 hover:text-destructive'
          onClick={(event) => {
            event.stopPropagation()
            setDeleting(staff)
          }}
        >
          <TrashIcon />
        </Button>
      </div>
    )

  const statusBadge = (staff: CanteenStaff) => (
    <Badge tone={STAFF_STATUS[staff.status].tone} dot>
      {STAFF_STATUS[staff.status].label}
    </Badge>
  )

  const columns: Column<CanteenStaff>[] = [
    {
      key: 'name',
      header: 'STAFF',
      sortKey: 'name',
      cell: (staff) => (
        <div className='grid min-w-0'>
          <span className='truncate text-sm font-semibold'>{staff.name}</span>
          <span className='truncate text-xs text-muted-foreground'>
            {staff.mobile ? `+91 ${staff.mobile}` : 'No mobile'}
            {staff.staff_id ? ' · School staff' : ''}
          </span>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'ROLE',
      sortKey: 'role',
      cell: (staff) => <Badge tone='info'>{STAFF_ROLE[staff.role]}</Badge>,
    },
    {
      key: 'daily_wage',
      header: 'DAILY WAGE',
      sortKey: 'daily_wage',
      align: 'right',
      cell: (staff) => <span className='tabular text-sm'>{money(staff.daily_wage)}</span>,
    },
    {
      key: 'joined_on',
      header: 'JOINED',
      sortKey: 'joined_on',
      hideBelow: 'lg',
      cell: (staff) => (
        <span className='text-xs text-muted-foreground'>{formatDate(staff.joined_on)}</span>
      ),
    },
    { key: 'status', header: 'STATUS', cell: statusBadge },
    { key: 'action', header: 'ACTION', align: 'right', cell: actions },
  ]

  const filtered = Boolean(search.search || search.role || search.status)

  return (
    <div className='grid gap-6'>
      <InsightCards items={cards} loading={insights.isPending} />

      <Card className='overflow-hidden'>
        <ListToolbar
          summary={
            list.data
              ? `${list.data.total} ${list.data.total === 1 ? 'staff member' : 'staff members'}`
              : ''
          }
          onClear={filtered ? onClear : undefined}
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => setSearch({ search: value || undefined })}
            placeholder='Search name or mobile'
            label='Search canteen staff'
          />
          <FilterSelect
            id='canteen-staff-role'
            label='Filter by role'
            allLabel='All roles'
            value={search.role}
            options={labelOptions(STAFF_ROLE)}
            onChange={(role) => setSearch({ role: role as CanteenStaffSearch['role'] })}
          />
          <FilterSelect
            id='canteen-staff-status'
            label='Filter by status'
            allLabel='All statuses'
            value={search.status}
            options={toneOptions(STAFF_STATUS)}
            onChange={(status) => setSearch({ status: status as CanteenStaffSearch['status'] })}
          />
          {canManage && (
            <Button onClick={openCreate}>
              <PlusIcon />
              Add staff
            </Button>
          )}
        </ListToolbar>

        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(staff) => staff.id}
          loading={list.isFetching}
          error={list.isError ? list.error.message : null}
          onRetry={() => void list.refetch()}
          onRowClick={canManage ? openEdit : undefined}
          sort={{ sort: search.sort, order: search.order ?? 'desc' }}
          onSortChange={(next) => setSearch(next as Partial<CanteenStaffSearch>)}
          empty={{
            icon: filtered ? CircleOff : UsersRound,
            title: filtered ? 'No staff match these filters' : 'No canteen staff yet',
            description: filtered
              ? 'Try another name or clear the filters.'
              : 'Add the cooks, cashiers and helpers so daily attendance can be marked.',
            action:
              !filtered && canManage ? (
                <Button onClick={openCreate}>
                  <PlusIcon />
                  Add staff
                </Button>
              ) : undefined,
          }}
          card={(staff) => (
            <div className='grid gap-2 p-3'>
              <div className='flex items-start justify-between gap-2'>
                <div className='grid min-w-0'>
                  <span className='truncate text-sm font-semibold'>{staff.name}</span>
                  <span className='text-xs text-muted-foreground'>
                    {staff.mobile ? `+91 ${staff.mobile}` : 'No mobile'}
                  </span>
                </div>
                {statusBadge(staff)}
              </div>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div className='flex items-center gap-2'>
                  <Badge tone='info'>{STAFF_ROLE[staff.role]}</Badge>
                  <span className='tabular text-xs text-muted-foreground'>
                    {money(staff.daily_wage)} / day
                  </span>
                </div>
                {actions(staff)}
              </div>
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: list.data?.total ?? 0,
            label: 'staff',
            onPageChange: onPage,
          }}
        />
      </Card>

      {formOpen && <StaffFormModal staff={editing} onClose={() => setFormOpen(false)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Remove ${deleting?.name ?? 'staff member'}?`}
        description='They leave the roster. Past attendance and wage history stay.'
        confirmText='Remove'
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          if (!deleting) return
          try {
            await remove.mutateAsync(deleting.id)
            alerts.success('Canteen staff removed')
            setDeleting(null)
          } catch (error) {
            alerts.error(toApiError(error).message)
          }
        }}
      />
    </div>
  )
}
