import { useEffect, useState, type FormEvent } from 'react'
import { Check, Plus, Trash } from 'lucide-react'
import { AppModal } from '@/components/common/app-modal'
import { ErrorState } from '@/components/common/display'
import { FormField } from '@/components/common/form-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { RootError } from '@/features/setup/components/setup-shared'
import { fieldErrorsOf } from '@/features/setup/form-actions'
import { alerts } from '@/lib/alerts'
import { cn } from '@/lib/utils'
import {
  staffApi,
  useStaffBank,
  useStaffMutation,
  type BankDetails,
  type BankInput,
  type QualificationInput,
  type StaffDetail,
} from '../api'
import {
  toQualificationDrafts,
  toQualificationInputs,
  validateQualifications,
  type QualificationDraft,
} from '../qualification-draft'
import { QualificationsEditor } from './qualifications-editor'

const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/
const ACCOUNT_NO = /^\d{9,18}$/
const PAN = /^[A-Z]{5}\d{4}[A-Z]$/

export function QualificationsModal({
  staff,
  open,
  onOpenChange,
}: {
  staff: StaffDetail
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const save = useStaffMutation((items: QualificationInput[]) =>
    staffApi.qualifications(staff.id, items)
  )
  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title='Edit qualifications'
      description='Degrees and certificates, newest first. Empty rows are skipped.'
      formId='qualifications-form'
      size='lg'
      className='sm:max-w-[704px]'
      loading={save.isPending}
    >
      {open && (
        <QualificationsForm
          staff={staff}
          save={save.mutateAsync}
          onDone={() => onOpenChange(false)}
        />
      )}
    </AppModal>
  )
}

function QualificationsForm({
  staff,
  save,
  onDone,
}: {
  staff: StaffDetail
  save: (items: QualificationInput[]) => Promise<StaffDetail>
  onDone: () => void
}) {
  const [rows, setRows] = useState<QualificationDraft[]>(() =>
    toQualificationDrafts(staff.qualifications)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const next = validateQualifications(rows, 'items')
    setErrors(next)
    if (Object.keys(next).length) return
    try {
      await save(toQualificationInputs(rows))
      alerts.success('Qualifications saved')
      onDone()
    } catch (error) {
      setErrors(fieldErrorsOf(error))
    }
  }

  return (
    <form id='qualifications-form' onSubmit={submit} noValidate className='grid gap-4'>
      <RootError message={errors.root} />
      <QualificationsEditor
        value={rows}
        prefix='items'
        errors={errors}
        onChange={(next) => {
          setRows(next)
          setErrors({})
        }}
      />
    </form>
  )
}

export function BankModal({
  staff,
  open,
  onOpenChange,
  addNew = false,
}: {
  staff: StaffDetail
  open: boolean
  onOpenChange: (open: boolean) => void
  addNew?: boolean
}) {
  const hasAccounts = Boolean(staff.bank.complete || (staff.banks && staff.banks.length > 0))
  const current = useStaffBank(staff.id, open && hasAccounts)
  const save = useStaffMutation((input: BankInput[]) => staffApi.saveBank(staff.id, input))
  const loading = hasAccounts && current.isPending

  return (
    <AppModal
      open={open}
      onOpenChange={onOpenChange}
      title={
        hasAccounts
          ? addNew
            ? 'Add another bank account'
            : 'Manage bank accounts'
          : 'Add bank account'
      }
      description='Used for salary payments. Select which account is primary for payroll.'
      formId='bank-form'
      loading={save.isPending}
      size='lg'
      className='sm:max-w-[704px]'
    >
      {open &&
        (loading ? (
          <div className='grid gap-3'>
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className='h-14' />
            ))}
          </div>
        ) : current.isError ? (
          <ErrorState message={current.error.message} onRetry={() => current.refetch()} />
        ) : (
          <BankForm
            initial={current.data}
            addNew={addNew}
            fallbackName={staff.name}
            save={save.mutateAsync}
            onDone={() => onOpenChange(false)}
          />
        ))}
    </AppModal>
  )
}

function BankForm({
  initial,
  addNew,
  fallbackName,
  save,
  onDone,
}: {
  initial?: BankDetails[] | BankDetails
  addNew: boolean
  fallbackName: string
  save: (input: BankInput[]) => Promise<StaffDetail>
  onDone: () => void
}) {
  const [drafts, setDrafts] = useState<BankInput[]>(() => {
    const list = Array.isArray(initial) ? initial : initial ? [initial] : []
    if (list.length > 0) {
      const existing = list.map((item, idx) => ({
        id: item.id,
        account_holder: item.account_holder ?? fallbackName,
        bank_name: item.bank_name ?? '',
        ifsc: item.ifsc ?? '',
        account_no: item.account_no ?? '',
        pan: item.pan ?? '',
        is_primary: item.is_primary ?? idx === 0,
      }))
      if (!addNew) return existing
      return [
        ...existing,
        {
          account_holder: fallbackName,
          bank_name: '',
          ifsc: '',
          account_no: '',
          pan: '',
          is_primary: false,
        },
      ]
    }
    return [
      {
        account_holder: fallbackName,
        bank_name: '',
        ifsc: '',
        account_no: '',
        pan: '',
        is_primary: true,
      },
    ]
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  const [focusIndex] = useState(() => (addNew ? drafts.length - 1 : null))

  useEffect(() => {
    if (focusIndex === null) return
    const field = document.getElementById(`bank_name_${focusIndex}`)
    field?.scrollIntoView({ block: 'center' })
    field?.focus()
  }, [focusIndex])

  const updateDraft = (index: number, field: keyof BankInput, value: unknown) => {
    setDrafts((prev) => prev.map((d, i) => (i === index ? { ...d, [field]: value } : d)))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[`${index}.${field}`]
      delete next.root
      return next
    })
  }

  const setPrimary = (index: number) => {
    setDrafts((prev) =>
      prev.map((d, i) => ({
        ...d,
        is_primary: i === index,
      }))
    )
  }

  const addAccount = () => {
    setDrafts((prev) => [
      ...prev,
      {
        account_holder: fallbackName,
        bank_name: '',
        ifsc: '',
        account_no: '',
        pan: '',
        is_primary: prev.length === 0,
      },
    ])
  }

  const removeAccount = (index: number) => {
    if (drafts.length <= 1) return
    setDrafts((prev) => {
      const removedIsPrimary = prev[index]?.is_primary
      const filtered = prev.filter((_, i) => i !== index)
      if (removedIsPrimary && filtered.length > 0) {
        filtered[0] = { ...filtered[0], is_primary: true }
      }
      return filtered
    })
  }

  const upper = (value: string) => value.replace(/\s/g, '').toUpperCase()

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    const seen = new Set<string>()
    drafts.forEach((d, idx) => {
      if (!d.account_holder || d.account_holder.trim().length < 2) {
        next[`${idx}.account_holder`] = 'Enter the account holder name'
      }
      if (!d.bank_name || d.bank_name.trim().length < 2) {
        next[`${idx}.bank_name`] = 'Enter the bank name'
      }
      if (!d.ifsc || !IFSC.test(d.ifsc)) {
        next[`${idx}.ifsc`] = 'IFSC must be 11 characters like IDIB000T012'
      }
      if (!d.account_no || !ACCOUNT_NO.test(d.account_no)) {
        next[`${idx}.account_no`] = 'Account number must be 9 to 18 digits'
      }
      if (d.pan && !PAN.test(d.pan)) {
        next[`${idx}.pan`] = 'PAN must look like ABCPV1234K'
      }
      const normalizedIfsc = d.ifsc.trim().toUpperCase()
      const normalizedNo = d.account_no.trim()
      if (normalizedIfsc && normalizedNo) {
        const key = `${normalizedIfsc}::${normalizedNo}`
        if (seen.has(key)) {
          next[`${idx}.account_no`] = 'This bank account is already added'
        } else {
          seen.add(key)
        }
      }
    })
    setErrors(next)
    if (Object.keys(next).length) return

    try {
      const hasPrimary = drafts.some((d) => d.is_primary)
      const payload: BankInput[] = drafts.map((d, i) => ({
        id: d.id,
        account_holder: d.account_holder.trim(),
        bank_name: d.bank_name.trim(),
        ifsc: d.ifsc.trim(),
        account_no: d.account_no.trim(),
        pan: d.pan ? d.pan.trim() : null,
        is_primary: hasPrimary ? Boolean(d.is_primary) : i === 0,
      }))
      await save(payload)
      alerts.success('Bank details saved')
      onDone()
    } catch (error) {
      setErrors(fieldErrorsOf(error))
    }
  }

  return (
    <form id='bank-form' onSubmit={submit} noValidate className='flex flex-col gap-4'>
      <RootError message={errors.root} />
      <div className='flex max-h-[60vh] flex-col gap-4 overflow-x-hidden overflow-y-auto px-1'>
        {drafts.map((d, index) => (
          <div
            key={index}
            className='relative flex flex-col gap-3 rounded-lg border bg-card/60 p-4 shadow-sm'
          >
            <div className='flex flex-wrap items-center justify-between gap-2 border-b pb-2.5'>
              <div className='flex items-center gap-2'>
                <span className='text-sm font-semibold text-foreground'>
                  {d.bank_name ? d.bank_name : `Bank account ${index + 1}`}
                </span>
                <button
                  type='button'
                  onClick={() => setPrimary(index)}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
                    d.is_primary
                      ? 'border-primary bg-primary/10 font-semibold text-primary'
                      : 'border-border bg-muted/40 text-muted-foreground hover:bg-muted'
                  )}
                >
                  <Check
                    className={cn(
                      'size-3',
                      d.is_primary ? 'text-primary opacity-100' : 'opacity-0'
                    )}
                  />
                  {d.is_primary ? 'Primary (salary)' : 'Select as primary'}
                </button>
              </div>
              {drafts.length > 1 && (
                <button
                  type='button'
                  aria-label={`Remove ${d.bank_name || `bank account ${index + 1}`}`}
                  onClick={() => removeAccount(index)}
                  className='inline-flex size-8 items-center justify-center rounded-md border border-[#FDA29B] bg-white text-[#D92D20] hover:bg-rose-50 transition-colors'
                  title='Remove account'
                >
                  <Trash className='size-3.5 stroke-[1.75]' />
                </button>
              )}
            </div>

            <div className='grid min-w-0 gap-4 sm:grid-cols-2'>
              <FormField
                id={`account_holder_${index}`}
                label='Account holder'
                required
                error={errors[`${index}.account_holder`]}
                className='min-w-0 sm:col-span-2'
              >
                <Input
                  id={`account_holder_${index}`}
                  maxLength={120}
                  size='sm'
                  className='w-full border-[#9AA49F] bg-white px-3 h-8 text-[13px] rounded-md focus-visible:border-[#127D48] focus-visible:ring-2 focus-visible:ring-[#127D48]/20'
                  value={d.account_holder}
                  onChange={(event) => updateDraft(index, 'account_holder', event.target.value)}
                />
              </FormField>
              <FormField
                id={`bank_name_${index}`}
                label='Bank'
                required
                error={errors[`${index}.bank_name`]}
                className='min-w-0'
              >
                <Input
                  id={`bank_name_${index}`}
                  placeholder='Indian Bank'
                  maxLength={80}
                  size='sm'
                  className='h-8 w-full border-[#9AA49F] bg-white px-3 text-[13px] rounded-md focus-visible:border-[#127D48] focus-visible:ring-2 focus-visible:ring-[#127D48]/20'
                  value={d.bank_name}
                  onChange={(event) => updateDraft(index, 'bank_name', event.target.value)}
                />
              </FormField>
              <FormField
                id={`ifsc_${index}`}
                label='IFSC'
                required
                error={errors[`${index}.ifsc`]}
                className='min-w-0'
              >
                <Input
                  id={`ifsc_${index}`}
                  placeholder='IDIB000T012'
                  maxLength={11}
                  size='sm'
                  className='h-8 w-full border-[#9AA49F] bg-white px-3 text-[13px] rounded-md font-mono uppercase focus-visible:border-[#127D48] focus-visible:ring-2 focus-visible:ring-[#127D48]/20'
                  value={d.ifsc}
                  onChange={(event) => updateDraft(index, 'ifsc', upper(event.target.value))}
                />
              </FormField>
              <FormField
                id={`account_no_${index}`}
                label='Account number'
                required
                error={errors[`${index}.account_no`]}
                className='min-w-0'
              >
                <Input
                  id={`account_no_${index}`}
                  inputMode='numeric'
                  autoComplete='off'
                  maxLength={18}
                  size='sm'
                  className='h-8 w-full border-[#9AA49F] bg-white px-3 text-[13px] rounded-md font-mono focus-visible:border-[#127D48] focus-visible:ring-2 focus-visible:ring-[#127D48]/20'
                  value={d.account_no}
                  onChange={(event) =>
                    updateDraft(index, 'account_no', event.target.value.replace(/\D/g, ''))
                  }
                />
              </FormField>
              <FormField
                id={`pan_${index}`}
                label='PAN'
                error={errors[`${index}.pan`]}
                hint='Optional'
                className='min-w-0'
              >
                <Input
                  id={`pan_${index}`}
                  placeholder='ABCPV1234K'
                  autoComplete='off'
                  maxLength={10}
                  size='sm'
                  className='h-8 w-full border-[#9AA49F] bg-white px-3 text-[13px] rounded-md font-mono uppercase focus-visible:border-[#127D48] focus-visible:ring-2 focus-visible:ring-[#127D48]/20'
                  value={d.pan ?? ''}
                  onChange={(event) => updateDraft(index, 'pan', upper(event.target.value))}
                />
              </FormField>
            </div>
          </div>
        ))}
      </div>

      <Button
        type='button'
        variant='secondary'
        size='sm'
        onClick={addAccount}
        className='border border-[#C6CEC9] bg-white text-[#171B19] hover:bg-[#F9FAFB] font-medium h-8 px-3 gap-1.5 self-start'
      >
        <Plus className='size-3.5 stroke-[1.75]' />
        Add another bank account
      </Button>
    </form>
  )
}
