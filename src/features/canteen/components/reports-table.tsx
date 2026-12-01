import { FileX } from 'lucide-react'
import { DataTable, type Column } from '@/components/common/data-table'

export function ReportTable<T>({
  rows,
  columns,
  rowKey,
  empty,
}: {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string | number
  empty: string
}) {
  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowKey={rowKey}
      empty={{ icon: FileX, title: empty }}
      card={(row) => (
        <dl className='grid grid-cols-2 gap-x-4 gap-y-2 p-3 text-sm'>
          {columns.map((column) => (
            <div key={column.key} className='grid min-w-0'>
              <dt className='text-[11px] font-semibold text-muted-foreground'>{column.header}</dt>
              <dd className='tabular truncate font-medium'>{column.cell(row)}</dd>
            </div>
          ))}
        </dl>
      )}
    />
  )
}
