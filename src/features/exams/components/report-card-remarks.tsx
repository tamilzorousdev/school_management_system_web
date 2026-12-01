import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { AppModal } from '@/components/common/app-modal'
import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/input'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatDate } from '@/lib/format'
import {
  useUpdateReportCardRemark,
  type ReportCard,
  type ReportCardParams,
} from '../report-card-api'

const MAX_REMARK = 500
const FIELD_ID = 'report-card-remark'

interface RemarksBlockProps {
  data: ReportCard
  studentId: number
  scope: ReportCardParams
  canEdit: boolean
}

export function RemarksBlock({ data, studentId, scope, canEdit }: RemarksBlockProps) {
  const [editing, setEditing] = useState(false)
  const { teacher_remark, auto_remark, remark_by, remark_updated_at } = data

  return (
    <div className='px-2 pb-2 text-[9px] sm:text-[10px]'>
      <div className='border border-black px-2 py-1.5'>
        <div className='flex items-center justify-between gap-2'>
          <p className='font-bold text-[#111827]'>
            {teacher_remark ? "Class teacher's remark" : 'Remarks'}
          </p>
          {canEdit && (
            <Button
              variant='text'
              size='sm'
              className='h-6 px-2 print:hidden'
              onClick={() => setEditing(true)}
            >
              <Pencil />
              Edit remark
            </Button>
          )}
        </div>
        {teacher_remark ? (
          <>
            <p className='mt-0.5 font-medium whitespace-pre-line'>{teacher_remark}</p>
            {remark_by && (
              <p className='mt-1 text-[8px] text-black/60 sm:text-[9px]'>
                By {remark_by.name} · {formatDate(remark_updated_at)}
              </p>
            )}
          </>
        ) : (
          <p className='mt-0.5 text-black/60'>
            {auto_remark || '—'}
            <span className='ml-1.5 inline-block rounded-sm border border-black/30 px-1 text-[8px] font-semibold uppercase print:hidden'>
              Suggested
            </span>
          </p>
        )}
      </div>
      {canEdit && (
        <EditRemarkModal
          open={editing}
          onOpenChange={setEditing}
          data={data}
          studentId={studentId}
          scope={scope}
        />
      )}
    </div>
  )
}

interface EditRemarkModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  data: ReportCard
  studentId: number
  scope: ReportCardParams
}

function EditRemarkModal({ open, onOpenChange, data, studentId, scope }: EditRemarkModalProps) {
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title='Edit remark'
      description={`${data.student.full_name} · ${data.scope.title}`}
    >
      {open && (
        <RemarkForm
          initial={data.teacher_remark ?? ''}
          suggestion={data.auto_remark}
          hasRemark={Boolean(data.teacher_remark)}
          studentId={studentId}
          scope={scope}
          onDone={() => onOpenChange(false)}
        />
      )}
    </AppModal>
  )
}

interface RemarkFormProps {
  initial: string
  suggestion: string
  hasRemark: boolean
  studentId: number
  scope: ReportCardParams
  onDone: () => void
}

function RemarkForm({ initial, suggestion, hasRemark, studentId, scope, onDone }: RemarkFormProps) {
  const [text, setText] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [action, setAction] = useState<'save' | 'clear' | null>(null)
  const update = useUpdateReportCardRemark(studentId)

  const send = async (kind: 'save' | 'clear') => {
    const remark = kind === 'clear' ? null : text.trim() || null
    setAction(kind)
    setError(null)
    try {
      await update.mutateAsync({ ...scope, remark })
      alerts.success(remark ? 'Remark saved' : 'Remark cleared')
      onDone()
    } catch (err) {
      const apiError = toApiError(err)
      setError(apiError.fieldError('remark') ?? apiError.message)
      alerts.error(apiError.message)
    } finally {
      setAction(null)
    }
  }

  return (
    <form
      noValidate
      className='grid gap-4'
      onSubmit={(event) => {
        event.preventDefault()
        void send('save')
      }}
    >
      {error && (
        <p
          role='alert'
          className='rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive'
        >
          {error}
        </p>
      )}
      <FormField id={FIELD_ID} label="Class teacher's remark">
        <Textarea
          id={FIELD_ID}
          rows={5}
          maxLength={MAX_REMARK}
          autoFocus
          value={text}
          placeholder='Write a short remark about the student for this report card.'
          onChange={(event) => setText(event.target.value)}
        />
        <div className='flex items-center justify-between gap-2 text-xs text-muted-foreground'>
          {suggestion ? (
            <button
              type='button'
              className='font-medium text-primary hover:underline'
              onClick={() => setText(suggestion.slice(0, MAX_REMARK))}
            >
              Use suggestion
            </button>
          ) : (
            <span />
          )}
          <span>
            {text.length}/{MAX_REMARK}
          </span>
        </div>
      </FormField>
      <DialogFooter className='sm:justify-between'>
        <Button
          type='button'
          variant='text'
          size='md'
          disabled={!hasRemark || update.isPending}
          loading={action === 'clear'}
          onClick={() => send('clear')}
        >
          Clear remark
        </Button>
        <div className='flex flex-col-reverse gap-2 sm:flex-row'>
          <Button
            type='button'
            variant='secondary'
            size='md'
            disabled={update.isPending}
            onClick={onDone}
          >
            Cancel
          </Button>
          <Button type='submit' variant='primary' size='md' loading={action === 'save'}>
            Save
          </Button>
        </div>
      </DialogFooter>
    </form>
  )
}
