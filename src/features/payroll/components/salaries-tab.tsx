import { useState } from 'react'
import { EditIcon, PlusIcon, WalletIcon } from '@/components/common/icon'
import { DataTable, type Column } from '@/components/common/data-table'
import { FilterSelect, ListToolbar, SearchBox } from '@/components/common/list-toolbar'
import { SegmentedControl } from '@/components/common/segmented-control'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { StatusPill } from '@/features/attendance/components/students-tab'
import { formatDate } from '@/lib/format'
import { useSalaries, type SalaryStaff } from '../api'
import { rupees, staffText } from '../labels'
import type { PayrollSearch, SalaryFilter } from '../search'
import { SalaryModal } from './salary-modal'

const LIMIT = 20

const SALARY_OPTIONS: { value: SalaryFilter; label: string }[] = [
  { value: 'set', label: 'Has salary' },
  { value: 'missing', label: 'No salary' },
]

const notSet = <StatusPill tone='warning' label='Not set' />

export function SalariesTab({
  search,
  canManage,
  onSearchChange,
}: {
  search: PayrollSearch
  canManage: boolean
  onSearchChange: (patch: Partial<PayrollSearch>) => void
}) {
  const page = search.page ?? 1
  const salaries = useSalaries({
    page,
    limit: LIMIT,
    search: search.search,
    has_structure: search.salary ? search.salary === 'set' : undefined,
  })
  const [editing, setEditing] = useState<number | null>(null)
  const filtered = Boolean(search.search || search.salary)
  const total = salaries.data?.total

  useShortcut('app.refresh', () => void salaries.refetch())

  const editButton = (row: SalaryStaff) =>
    canManage &&
    (row.structure ? (
      <Button
        variant='ghost'
        size='icon-sm'
        title='Edit salary'
        aria-label={`Edit salary for ${row.name}`}
        className='text-slate-500 hover:bg-[#EAF7F0] hover:text-[#127D48] dark:text-slate-400 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400'
        onClick={(event) => {
          event.stopPropagation()
          setEditing(row.user_id)
        }}
      >
        <EditIcon className='size-4' />
      </Button>
    ) : (
      <Button
        variant='outline'
        size='sm'
        aria-label={`Set salary for ${row.name}`}
        onClick={(event) => {
          event.stopPropagation()
          setEditing(row.user_id)
        }}
      >
        <PlusIcon />
        Set salary
      </Button>
    ))

  const money = (value: number | undefined) =>
    value === undefined ? (
      notSet
    ) : (
      <span className='tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
        {rupees(value)}
      </span>
    )

  const columns: Column<SalaryStaff>[] = [
    {
      key: 'staff',
      header: 'STAFF ⇅',
      cell: (row) => (
        <div className='grid min-w-0'>
          <span className='truncate text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
            {row.name}
          </span>
          <span className='font-mono text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
            {row.employee_no}
          </span>
        </div>
      ),
    },
    {
      key: 'designation',
      header: 'DESIGNATION',
      cell: (row) => (
        <div className='grid min-w-0'>
          <span className='truncate text-[13px] leading-[18px] text-slate-800 dark:text-slate-200'>
            {row.designation}
          </span>
          {row.department && (
            <span className='truncate text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
              {row.department}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'from',
      header: 'EFFECTIVE FROM',
      hideBelow: 'xl',
      cell: (row) =>
        row.structure ? (
          <span className='tabular text-[13px] leading-[18px] text-slate-600 dark:text-slate-400'>
            {formatDate(row.structure.effective_from)}
          </span>
        ) : (
          <span className='text-slate-400'>—</span>
        ),
    },
    {
      key: 'gross',
      header: 'MONTHLY GROSS',
      align: 'right',
      cell: (row) => money(row.structure?.monthly_gross),
    },
    {
      key: 'deductions',
      header: 'DEDUCTIONS',
      align: 'right',
      hideBelow: 'lg',
      cell: (row) =>
        row.structure ? (
          <span className='tabular text-[13px] leading-[18px] text-slate-500 dark:text-slate-400'>
            {rupees(row.structure.monthly_deductions)}
          </span>
        ) : (
          <span className='text-slate-400'>—</span>
        ),
    },
    {
      key: 'net',
      header: 'NET PAY',
      align: 'right',
      cell: (row) =>
        row.structure ? (
          <span className='tabular text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
            {rupees(row.structure.monthly_net)}
          </span>
        ) : (
          <span className='text-slate-400'>—</span>
        ),
    },
    ...(canManage
      ? [{ key: 'actions', header: 'ACTION', align: 'right' as const, cell: editButton }]
      : []),
  ]

  return (
    <div className='grid gap-4'>
      <ListToolbar
        summary={total !== undefined ? staffText(total) : ''}
        onClear={
          filtered ? () => onSearchChange({ search: undefined, salary: undefined }) : undefined
        }
      >
        <SearchBox
          value={search.search ?? ''}
          onChange={(value) => onSearchChange({ search: value || undefined })}
          placeholder='Search name, employee no, designation'
          label='Search staff salaries'
        />
        <FilterSelect
          id='salary-filter'
          label='Filter by salary'
          allLabel='All staff'
          value={search.salary}
          options={SALARY_OPTIONS}
          onChange={(value) => onSearchChange({ salary: value as SalaryFilter | undefined })}
        />
      </ListToolbar>
      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
          <div className='flex flex-wrap items-center gap-3'>
            <h2 className='font-bold'>Staff salaries</h2>
            <SegmentedControl
              label='Filter by salary status'
              value={search.salary ?? 'all'}
              onChange={(value) =>
                onSearchChange({
                  salary: value === 'all' ? undefined : (value as SalaryFilter),
                })
              }
              options={[
                { value: 'all', label: 'All' },
                { value: 'set', label: 'Has salary' },
                { value: 'missing', label: 'No salary' },
              ]}
            />
          </div>
          {total !== undefined && (
            <span className='text-xs text-muted-foreground'>{staffText(total)}</span>
          )}
        </div>
        <DataTable
          rows={salaries.data?.items ?? []}
          columns={columns}
          rowKey={(row) => row.user_id}
          loading={salaries.isFetching}
          error={salaries.isError ? salaries.error.message : null}
          onRetry={() => salaries.refetch()}
          empty={
            filtered
              ? {
                  icon: WalletIcon,
                  title: 'No staff match',
                  description: 'Try a different name or clear the filters.',
                }
              : {
                  icon: WalletIcon,
                  title: 'No staff yet',
                  description: 'Add staff in the Staff page, then set their salary here.',
                }
          }
          pagination={
            total !== undefined
              ? {
                  page,
                  limit: LIMIT,
                  total,
                  label: 'staff',
                  onPageChange: (next) => onSearchChange({ page: next }),
                }
              : undefined
          }
          card={(row) => (
            <div className='table-typography grid gap-2'>
              <div className='flex items-start justify-between gap-2'>
                <span className='grid min-w-0'>
                  <span className='truncate text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
                    {row.name}
                  </span>
                  <span className='truncate text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                    {row.employee_no} · {row.designation}
                  </span>
                </span>
                {row.structure ? (
                  <span className='tabular shrink-0 text-right text-[13px] font-semibold text-slate-900 dark:text-slate-100'>
                    {rupees(row.structure.monthly_net)}
                    <span className='block text-[11px] font-medium text-slate-500 dark:text-slate-400'>
                      net a month
                    </span>
                  </span>
                ) : (
                  notSet
                )}
              </div>
              {row.structure && (
                <span className='tabular text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                  Gross {rupees(row.structure.monthly_gross)} · Deductions{' '}
                  {rupees(row.structure.monthly_deductions)}
                </span>
              )}
              {canManage && <div>{editButton(row)}</div>}
            </div>
          )}
        />
        {editing && <SalaryModal userId={editing} onClose={() => setEditing(null)} />}
      </Card>
    </div>
  )
}
