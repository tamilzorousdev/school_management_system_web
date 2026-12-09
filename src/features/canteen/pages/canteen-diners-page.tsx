import { useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import {
  CircleOff,
  CreditCard,
  GraduationCap,
  ShieldAlert,
  UserRoundCheck,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { EyeIcon, PlusIcon } from '@/components/common/icon'
import { Avatar } from '@/components/common/avatar'
import { DataTable, type Column } from '@/components/common/data-table'
import { InsightCards, type Insight } from '@/components/common/insight-cards'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { Page, PageHeader } from '@/components/common/page'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { can, useMe } from '@/features/auth/api'
import { useDinerInsights, useDiners, type Diner } from '../api-sales'
import { DinersCardLookup } from '../components/diners-card-lookup'
import { DinersDetailSheet } from '../components/diners-detail-sheet'
import { DinersEditModal } from '../components/diners-edit-modal'
import { DinersEnrolModal } from '../components/diners-enrol-modal'
import {
  CARD_STATUS,
  CARD_STATUS_OPTIONS,
  DIET,
  DIET_OPTIONS,
  DINER_STATUS,
  DINER_STATUS_OPTIONS,
  DINER_TYPE,
  DINER_TYPE_OPTIONS,
  money,
  personLine,
} from '../labels-sales'
import type { CanteenDinersSearch } from '../search-diners'

const route = getRouteApi('/_app/canteen/diners')
const LIMIT = 20

export function CanteenDinersPage() {
  const search = route.useSearch()
  const navigate = useNavigate({ from: '/canteen/diners' })
  const me = useMe().data
  const canManage = can(me, 'canteen.manage')
  const [enrolling, setEnrolling] = useState(false)
  const [viewingId, setViewingId] = useState<number | null>(null)
  const [editing, setEditing] = useState<Diner | null>(null)

  const diners = useDiners({ ...search, limit: LIMIT })
  const insights = useDinerInsights()
  const data = insights.data

  const setSearch = (patch: Partial<CanteenDinersSearch>) =>
    navigate({ search: (prev) => ({ ...prev, page: 1, ...patch }), replace: true })

  const toggle = (patch: Partial<CanteenDinersSearch>, active: boolean) =>
    setSearch(
      active
        ? Object.fromEntries(Object.keys(patch).map((key) => [key, undefined]))
        : { person_type: undefined, status: undefined, card_status: undefined, ...patch }
    )

  const cards: Insight[] = [
    {
      key: 'total',
      label: 'All diners',
      value: data?.total ?? 0,
      hint: `${data?.students ?? 0} students · ${data?.staff ?? 0} staff`,
      icon: UsersRound,
      tone: 'primary',
      active: !search.person_type && !search.status && !search.card_status,
      onClick: () =>
        setSearch({ person_type: undefined, status: undefined, card_status: undefined }),
    },
    {
      key: 'students',
      label: 'Students',
      value: data?.students ?? 0,
      icon: GraduationCap,
      tone: 'info',
      active: search.person_type === 'student',
      onClick: () => toggle({ person_type: 'student' }, search.person_type === 'student'),
    },
    {
      key: 'active',
      label: 'Active',
      value: data?.active ?? 0,
      hint: `${data?.staff ?? 0} staff on the list`,
      icon: UserRoundCheck,
      tone: 'success',
      active: search.status === 'active',
      onClick: () => toggle({ status: 'active' }, search.status === 'active'),
    },
    {
      key: 'blocked',
      label: 'Blocked cards',
      value: data?.blocked_cards ?? 0,
      hint: `${data?.low_balance ?? 0} low balances`,
      icon: ShieldAlert,
      tone: 'danger',
      active: search.card_status === 'blocked',
      onClick: () => toggle({ card_status: 'blocked' }, search.card_status === 'blocked'),
    },
  ]

  const cell = (diner: Diner) => (
    <div className='flex items-center gap-3'>
      <Avatar name={diner.person.name} />
      <div className='grid min-w-0'>
        <span className='truncate text-[13px] font-semibold'>{diner.person.name}</span>
        <span className='truncate text-xs text-muted-foreground'>{personLine(diner.person)}</span>
      </div>
    </div>
  )

  const columns: Column<Diner>[] = [
    { key: 'name', header: 'DINER', sortKey: 'name', cell },
    {
      key: 'type',
      header: 'TYPE',
      hideBelow: 'lg',
      cell: (diner) => <span className='text-[13px]'>{DINER_TYPE[diner.person_type]}</span>,
    },
    {
      key: 'card_no',
      header: 'MEAL CARD',
      sortKey: 'card_no',
      cell: (diner) => (
        <div className='flex items-center gap-2'>
          <span className='tabular text-[13px]'>{diner.card_no}</span>
          {diner.card_status !== 'active' && (
            <Badge tone={CARD_STATUS[diner.card_status].tone}>
              {CARD_STATUS[diner.card_status].label}
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'diet',
      header: 'DIET',
      hideBelow: 'xl',
      cell: (diner) => <span className='text-[13px]'>{DIET[diner.diet]}</span>,
    },
    {
      key: 'status',
      header: 'STATUS',
      cell: (diner) => (
        <Badge tone={DINER_STATUS[diner.status].tone} dot>
          {DINER_STATUS[diner.status].label}
        </Badge>
      ),
    },
    {
      key: 'wallet_balance',
      header: 'BALANCE',
      sortKey: 'wallet_balance',
      align: 'right',
      cell: (diner) => (
        <span
          className={`tabular text-[13px] font-semibold ${diner.wallet_balance < 0 ? 'text-destructive' : ''}`}
        >
          {money(diner.wallet_balance)}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'ACTION',
      align: 'right',
      cell: (diner) => (
        <Button
          size='icon-sm'
          variant='outline'
          aria-label={`View ${diner.person.name}`}
          title='View diner'
          onClick={(event) => {
            event.stopPropagation()
            setViewingId(diner.id)
          }}
        >
          <EyeIcon />
        </Button>
      ),
    },
  ]

  const filtered = Boolean(
    search.search || search.person_type || search.status || search.card_status || search.diet
  )

  const enrolButton = canManage && (
    <Button variant='primary' size='md' onClick={() => setEnrolling(true)}>
      <PlusIcon className='size-4' />
      Enrol diner
    </Button>
  )

  return (
    <Page>
      <PageHeader
        eyebrow='Canteen'
        title='Diners and meal cards'
        description='Students and staff enrolled for canteen meals, with their meal card, diet and wallet balance.'
        actions={enrolButton}
      />

      <InsightCards items={cards} loading={insights.isPending} />

      <DinersCardLookup onOpen={(diner) => setViewingId(diner.id)} />

      <Card className='overflow-hidden'>
        <ListToolbar
          summary={
            diners.data
              ? `${diners.data.total} ${diners.data.total === 1 ? 'diner' : 'diners'}`
              : ''
          }
          onClear={filtered ? () => navigate({ search: { page: 1 }, replace: true }) : undefined}
        >
          <SearchBox
            value={search.search ?? ''}
            onChange={(value) => setSearch({ search: value || undefined })}
            placeholder='Search name, admission no. or card'
            label='Search diners'
          />
          <FilterSelect
            id='diner-type'
            label='Filter by type'
            allLabel='Students and staff'
            value={search.person_type}
            options={DINER_TYPE_OPTIONS}
            onChange={(value) =>
              setSearch({ person_type: value as CanteenDinersSearch['person_type'] })
            }
          />
          <FilterSelect
            id='diner-status'
            label='Filter by status'
            allLabel='All statuses'
            value={search.status}
            options={DINER_STATUS_OPTIONS}
            onChange={(value) => setSearch({ status: value as CanteenDinersSearch['status'] })}
          />
          <FilterSelect
            id='diner-card'
            label='Filter by card'
            allLabel='All cards'
            value={search.card_status}
            options={CARD_STATUS_OPTIONS}
            onChange={(value) =>
              setSearch({ card_status: value as CanteenDinersSearch['card_status'] })
            }
          />
          <FilterSelect
            id='diner-diet'
            label='Filter by diet'
            allLabel='All diets'
            value={search.diet}
            options={DIET_OPTIONS}
            onChange={(value) => setSearch({ diet: value as CanteenDinersSearch['diet'] })}
          />
        </ListToolbar>
        <DataTable
          rows={diners.data?.items ?? []}
          columns={columns}
          rowKey={(diner) => diner.id}
          loading={diners.isFetching}
          error={diners.isError ? diners.error.message : null}
          onRetry={() => diners.refetch()}
          onRowClick={(diner) => setViewingId(diner.id)}
          sort={{ sort: search.sort, order: search.order ?? 'desc' }}
          onSortChange={(next) => setSearch(next as Partial<CanteenDinersSearch>)}
          empty={{
            icon: filtered ? CircleOff : Wallet,
            title: filtered ? 'No diners match these filters' : 'No diners enrolled yet',
            description: filtered
              ? 'Try another name or card number, or clear the filters.'
              : 'Enrol students and staff to give them a meal card and a wallet.',
            action: !filtered && enrolButton,
          }}
          card={(diner) => (
            <div className='grid gap-2 p-3'>
              <div className='flex items-start justify-between gap-2'>
                {cell(diner)}
                <Badge tone={DINER_STATUS[diner.status].tone} dot className='shrink-0'>
                  {DINER_STATUS[diner.status].label}
                </Badge>
              </div>
              <div className='flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground'>
                <span className='flex items-center gap-1.5'>
                  <CreditCard className='size-3.5' />
                  {diner.card_no}
                  {diner.card_status !== 'active' && (
                    <Badge tone={CARD_STATUS[diner.card_status].tone}>
                      {CARD_STATUS[diner.card_status].label}
                    </Badge>
                  )}
                </span>
                <span className='tabular text-[13px] font-semibold text-foreground'>
                  {money(diner.wallet_balance)}
                </span>
              </div>
            </div>
          )}
          pagination={{
            page: search.page,
            limit: LIMIT,
            total: diners.data?.total ?? 0,
            label: 'diners',
            onPageChange: (page) => navigate({ search: (prev) => ({ ...prev, page }) }),
          }}
        />
      </Card>

      <DinersEnrolModal
        open={enrolling}
        onClose={() => setEnrolling(false)}
        onEnrolled={(diner) => setViewingId(diner.id)}
      />
      <DinersEditModal diner={editing} onClose={() => setEditing(null)} />
      <DinersDetailSheet
        dinerId={viewingId}
        canManage={canManage}
        onClose={() => setViewingId(null)}
        onEdit={setEditing}
      />
    </Page>
  )
}
