import { useState } from 'react'
import { Calculator } from 'lucide-react'
import { EyeIcon, ReceiptIcon } from '@/components/common/icon'
import { Combobox } from '@/components/common/combobox'
import { DataTable, type Column } from '@/components/common/data-table'
import { FormField } from '@/components/common/form-field'
import { useShortcut } from '@/components/shortcuts/shortcut-context'
import type { BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { StatusPill } from '@/features/attendance/components/students-tab'
import { alerts } from '@/lib/alerts'
import { recentMonths } from '@/features/attendance/labels'
import { fieldErrorsOf } from '@/features/setup/form-actions'
import { payrollApi, usePayrollMutation, usePayrollRuns, type PayrollRun } from '../api'
import { RUN_STATUS, daysText, rupees, staffText } from '../labels'
import { RunDetail } from './run-detail'

const LIMIT = 20

type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info'
const toPillTone = (tone: BadgeTone): PillTone =>
  tone === 'success' || tone === 'warning' || tone === 'danger' || tone === 'info'
    ? tone
    : 'neutral'

export function RunsTab({
  runId,
  page,
  canManage,
  onOpenRun,
  onPageChange,
  onOpenSalaries,
}: {
  runId?: number
  page: number
  canManage: boolean
  onOpenRun: (runId: number | undefined) => void
  onPageChange: (page: number) => void
  onOpenSalaries: () => void
}) {
  const months = recentMonths(12)
  const [month, setMonth] = useState<string | undefined>(months[1]?.value)
  const [monthError, setMonthError] = useState('')
  const runs = usePayrollRuns({ page, limit: LIMIT })
  const runMonth = usePayrollMutation((value: string) => payrollApi.runMonth(value))
  const total = runs.data?.total

  useShortcut('app.refresh', () => void runs.refetch(), { enabled: !runId })

  const startRun = async () => {
    if (!month) {
      setMonthError('Choose a month')
      return
    }
    setMonthError('')
    try {
      const result = await runMonth.mutateAsync(month)
      alerts.success(`${result.month_label} payroll calculated`, {
        description: `${staffText(result.staff_count)} · net ${rupees(result.total_net)}`,
      })
      onOpenRun(result.id)
    } catch (error) {
      const fields = fieldErrorsOf(error)
      if (fields.month) setMonthError(fields.month)
      else alerts.error(fields.root ?? Object.values(fields)[0])
    }
  }

  const statusBadge = (run: PayrollRun) => (
    <StatusPill tone={toPillTone(RUN_STATUS[run.status].tone)} label={RUN_STATUS[run.status].label} />
  )

  const columns: Column<PayrollRun>[] = [
    {
      key: 'month',
      header: 'MONTH',
      cell: (run) => (
        <span className='text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
          {run.month_label}
        </span>
      ),
    },
    { key: 'status', header: 'STATUS', cell: statusBadge },
    {
      key: 'staff',
      header: 'STAFF',
      align: 'right',
      cell: (run) => (
        <span className='tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
          {run.staff_count}
        </span>
      ),
    },
    {
      key: 'gross',
      header: 'GROSS',
      align: 'right',
      hideBelow: 'lg',
      cell: (run) => (
        <span className='tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
          {rupees(run.total_gross)}
        </span>
      ),
    },
    {
      key: 'deductions',
      header: 'DEDUCTIONS',
      align: 'right',
      hideBelow: 'lg',
      cell: (run) => (
        <span className='tabular text-[13px] leading-[18px] text-slate-500 dark:text-slate-400'>
          {rupees(run.total_deductions)}
        </span>
      ),
    },
    {
      key: 'net',
      header: 'NET PAY',
      align: 'right',
      cell: (run) => (
        <span className='tabular text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
          {rupees(run.total_net)}
        </span>
      ),
    },
    {
      key: 'days',
      header: 'WORKING DAYS',
      align: 'right',
      cell: (run) => (
        <span className='tabular text-[13px] leading-[18px] text-slate-700 dark:text-slate-300'>
          {run.working_days}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'ACTION',
      align: 'right',
      cell: (run) => (
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label={`View ${run.month_label} payroll run`}
          title='View payslips'
          className='text-slate-500 hover:bg-[#EAF7F0] hover:text-[#127D48] dark:text-slate-400 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400'
          onClick={(event) => {
            event.stopPropagation()
            onOpenRun(run.id)
          }}
        >
          <EyeIcon className='size-4' />
        </Button>
      ),
    },
  ]

  return (
    <div className='grid gap-4'>
      {canManage && (
        <Card className='p-4'>
          <div className='flex flex-wrap items-end gap-3'>
            <FormField
              id='payroll-month'
              label='Month'
              required
              error={monthError}
              className='w-full sm:w-56'
            >
              <Combobox
                id='payroll-month'
                label='Month'
                value={month}
                placeholder='Choose a month'
                searchPlaceholder='Search month'
                options={months}
                invalid={Boolean(monthError)}
                highlightSelected={false}
                size='sm'
                onChange={(value) => {
                  setMonth(value)
                  if (value) setMonthError('')
                }}
                className='sm:w-full'
              />
            </FormField>
            <Button size='sm' onClick={() => void startRun()} loading={runMonth.isPending}>
              <Calculator />
              Run payroll
            </Button>
            <p className='basis-full text-xs text-muted-foreground'>
              Running a month again recalculates its draft. Sundays and holidays are not working
              days; unpaid leave and absent days are loss of pay.
            </p>
          </div>
        </Card>
      )}
      {runId ? (
        <RunDetail
          runId={runId}
          canManage={canManage}
          onBack={() => onOpenRun(undefined)}
          onOpenSalaries={onOpenSalaries}
        />
      ) : (
        <Card className='overflow-hidden'>
          <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
            <h2 className='font-bold'>Payroll runs</h2>
            {total !== undefined && (
              <span className='tabular text-xs text-muted-foreground'>
                {total} {total === 1 ? 'run' : 'runs'}
              </span>
            )}
          </div>
          <DataTable
            rows={runs.data?.items ?? []}
            columns={columns}
            rowKey={(run) => run.id}
            loading={runs.isFetching}
            error={runs.isError ? runs.error.message : null}
            onRetry={() => runs.refetch()}
            onRowClick={(run) => onOpenRun(run.id)}
            empty={{
              icon: ReceiptIcon,
              title: 'No payroll runs yet',
              description: canManage
                ? 'Choose a month and run payroll to work out every payslip.'
                : 'Payroll has not been run for any month yet.',
            }}
            pagination={
              total !== undefined
                ? { page, limit: LIMIT, total, label: 'runs', onPageChange }
                : undefined
            }
            card={(run) => (
              <div className='table-typography grid gap-2'>
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
                    {run.month_label}
                  </span>
                  {statusBadge(run)}
                </div>
                <span className='tabular text-[13px] leading-[18px] font-semibold text-slate-900 dark:text-slate-100'>
                  {rupees(run.total_net)} net
                </span>
                <span className='tabular text-[12px] leading-[16px] text-slate-500 dark:text-slate-400'>
                  {staffText(run.staff_count)} · {daysText(run.working_days)} · Gross{' '}
                  {rupees(run.total_gross)}
                </span>
              </div>
            )}
          />
        </Card>
      )}
    </div>
  )
}
