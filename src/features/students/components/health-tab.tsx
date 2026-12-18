import { useEffect, useState } from 'react'
import { Syringe } from 'lucide-react'
import { CheckCircleIcon, EditIcon, PlusIcon, TrashIcon } from '@/components/common/icon'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState, ErrorState } from '@/components/common/display'
import { FormField } from '@/components/common/form-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { useStudentMutation } from '../api'
import {
  recordsApi,
  useHealth,
  type Health,
  type HealthInput,
  type StudentHealthIssue,
  type Vaccination,
  type VaccinationInput,
} from '../records-api'
import { Block, Facts } from './student-parts'

const DOCTOR_NAME_PATTERN = /^(?=.*\p{L})[\p{L}\p{M}\s.'(),&-]+$/u
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

export function HealthTab({ studentId, canManage }: { studentId: number; canManage: boolean }) {
  const health = useHealth(studentId)
  const [editing, setEditing] = useState(false)
  const [vaccine, setVaccine] = useState<Vaccination | 'new' | null>(null)
  const [removing, setRemoving] = useState<Vaccination | null>(null)
  const markGiven = useStudentMutation((item: Vaccination) =>
    recordsApi.updateVaccination(studentId, item.id, { given_on: today() })
  )
  const remove = useStudentMutation((id: number) => recordsApi.removeVaccination(studentId, id))

  if (health.isError)
    return <ErrorState message={health.error.message} onRetry={() => health.refetch()} />
  if (!health.data) return <Skeleton className='h-80' />
  const data = health.data
  const empty =
    !data.height_cm && !data.weight_kg && data.health_issues.length === 0 && !data.medications

  return (
    <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'>
      <Card className='p-4 sm:p-5'>
        <Block
          title='Health record'
          action={
            canManage && (
              <Button
                variant='secondary'
                className={empty ? 'h-8 px-3 gap-1.5 border border-[#C6CEC9] bg-white text-[#171B19] hover:bg-[#F9FAFB] font-medium' : 'w-[85px] h-9 px-4 gap-2 border border-[#C6CEC9] bg-white text-[#171B19] hover:bg-[#F9FAFB] font-medium'}
                size={empty ? 'sm' : 'md'}
                onClick={() => setEditing(true)}
              >
                {empty ? (
                  <PlusIcon className='size-4 stroke-[1.75]' />
                ) : (
                  <EditIcon className='size-4 stroke-[1.75] text-[#3C4440] dark:text-slate-300' />
                )}
                {empty ? 'Add' : 'Edit'}
              </Button>
            )
          }
        >
          {data.health_issues.length > 0 && (
            <div className='grid gap-1 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm'>
              {data.health_issues.map((issue) => (
                <span key={issue.health_issue_id}>
                  <span className='font-bold text-destructive'>{issue.name}:</span>{' '}
                  {issue.description ?? issue.issue_description ?? 'No additional notes'}
                </span>
              ))}
            </div>
          )}
          <Facts
            items={[
              ['Blood group', data.blood_group ?? '—'],
              ['Height', data.height_cm ? `${data.height_cm} cm` : '—'],
              ['Weight', data.weight_kg ? `${data.weight_kg} kg` : '—'],
              ['BMI', data.bmi ?? '—'],
              ['Medicines', data.medications ?? '—'],
              ['Last check-up', data.last_checkup_on ? formatDate(data.last_checkup_on) : '—'],
              ['Family doctor', data.doctor_name ?? '—'],
              ['Doctor mobile', data.doctor_mobile ? `+91 ${data.doctor_mobile}` : '—'],
            ]}
          />
        </Block>
      </Card>

      <Card className='p-4 sm:p-5'>
        <Block
          title='Vaccinations'
          action={
            canManage && (
              <Button size='sm' variant='secondary' onClick={() => setVaccine('new')}>
                <PlusIcon className='size-4 stroke-[1.75]' />
                Add
              </Button>
            )
          }
        >
          {data.vaccinations.length === 0 ? (
            <EmptyState
              icon={Syringe}
              title='No vaccinations recorded'
              description='Add given and upcoming doses to see what is due.'
              className='border-dashed'
            />
          ) : (
            <ul className='grid gap-2'>
              {data.vaccinations.map((item) => (
                <li
                  key={item.id}
                  className={cn(
                    'flex flex-wrap items-center gap-3 rounded-lg border p-3',
                    item.overdue && 'border-warning/40 bg-warning/5'
                  )}
                >
                  <span
                    className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-lg',
                      item.given_on ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                    )}
                  >
                    {item.given_on ? (
                      <CheckCircleIcon className='size-4' />
                    ) : (
                      <Syringe className='size-4' />
                    )}
                  </span>
                  <span className='grid min-w-0 flex-1'>
                    <span className='font-semibold'>
                      {item.vaccine}
                      {item.dose ? (
                        <span className='font-normal text-muted-foreground'> · {item.dose}</span>
                      ) : null}
                    </span>
                    <span className='text-xs text-muted-foreground'>
                      {item.given_on
                        ? `Given ${formatDate(item.given_on)}`
                        : item.due_on
                          ? `Due ${formatDate(item.due_on)}`
                          : 'No date'}
                    </span>
                  </span>
                  {item.overdue && <Badge tone='warning'>Overdue</Badge>}
                  {canManage && (
                    <span className='flex gap-1'>
                      {!item.given_on && (
                        <Button
                          size='sm'
                          variant='secondary'
                          loading={markGiven.isPending && markGiven.variables?.id === item.id}
                          onClick={async () => {
                            try {
                              await markGiven.mutateAsync(item)
                              alerts.success(`${item.vaccine} marked as given today`)
                            } catch (error) {
                              alerts.error(toApiError(error).message)
                            }
                          }}
                        >
                          Mark given
                        </Button>
                      )}
                      <Button
                        size='icon-sm'
                        variant='outline'
                        aria-label={`Edit ${item.vaccine}`}
                        title='Edit'
                        className='size-8 border border-[#EDF0EE] bg-white text-[#3C4440] hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                        onClick={() => setVaccine(item)}
                      >
                        <EditIcon className='size-4 stroke-[1.75]' />
                      </Button>
                      <Button
                        size='icon-sm'
                        variant='outline'
                        aria-label={`Delete ${item.vaccine}`}
                        title='Delete'
                        className='size-8 border border-[#FDA29B] text-[#D92D20] bg-white hover:bg-rose-50 dark:border-rose-900 dark:bg-card dark:text-rose-400 dark:hover:bg-rose-950/50'
                        onClick={() => setRemoving(item)}
                      >
                        <TrashIcon className='size-4 stroke-[1.75]' />
                      </Button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Block>
      </Card>

      {editing && (
        <HealthModal studentId={studentId} health={data} onClose={() => setEditing(false)} />
      )}
      {vaccine && (
        <VaccinationModal
          studentId={studentId}
          vaccination={vaccine === 'new' ? undefined : vaccine}
          onClose={() => setVaccine(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Delete ${removing?.vaccine ?? ''}?`}
        description='The entry is removed from the vaccination log.'
        confirmText='Delete'
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          if (!removing) return
          try {
            await remove.mutateAsync(removing.id)
            alerts.success(`${removing.vaccine} deleted`)
          } catch (error) {
            alerts.error(toApiError(error).message)
          }
          setRemoving(null)
        }}
      />
    </div>
  )
}

function HealthModal({
  studentId,
  health,
  onClose,
}: {
  studentId: number
  health: Health
  onClose: () => void
}) {
  const [draft, setDraft] = useState({
    height_cm: health.height_cm ? String(health.height_cm) : '',
    weight_kg: health.weight_kg ? String(health.weight_kg) : '',
    medications: health.medications ?? '',
    doctor_name: health.doctor_name ?? '',
    doctor_mobile: health.doctor_mobile ?? '',
    last_checkup_on: health.last_checkup_on ?? '',
  })
  const [issues, setIssues] = useState<StudentHealthIssue[]>(health.health_issues)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useStudentMutation((input: HealthInput) => recordsApi.saveHealth(studentId, input))
  const set = (field: keyof typeof draft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }
  const text = (value: string) => value.trim() || null
  const number = (value: string) => (value.trim() ? Number(value) : null)

  return (
    <AppModal
      open
      onOpenChange={(open) => !open && onClose()}
      title='Health record'
      description='Health issues are shown in red on the student profile.'
      formId='health-form'
      submitText='Save'
      loading={save.isPending}
      size='lg'
    >
      <form
        id='health-form'
        noValidate
        className='grid gap-4 sm:grid-cols-2'
        onSubmit={async (event) => {
          event.preventDefault()
          const next: Record<string, string> = {}
          if (
            draft.height_cm &&
            !(Number(draft.height_cm) >= 30 && Number(draft.height_cm) <= 250)
          ) {
            next.height_cm = 'Height in cm, 30 to 250'
          }
          if (
            draft.weight_kg &&
            !(Number(draft.weight_kg) >= 5 && Number(draft.weight_kg) <= 200)
          ) {
            next.weight_kg = 'Weight in kg, 5 to 200'
          }
          const doctorName = draft.doctor_name.trim()
          if (doctorName && (doctorName.length < 2 || !DOCTOR_NAME_PATTERN.test(doctorName))) {
            next.doctor_name = 'Enter a valid doctor name (letters only, no numbers)'
          }
          if (draft.doctor_mobile && !/^[6-9]\d{9}$/.test(draft.doctor_mobile)) {
            next.doctor_mobile = 'Enter a valid 10-digit mobile number'
          }
          setErrors(next)
          if (Object.keys(next).length) return
          try {
            await save.mutateAsync({
              height_cm: number(draft.height_cm),
              weight_kg: number(draft.weight_kg),
              health_issues: issues.map((issue) => ({
                health_issue_id: issue.health_issue_id,
                description: issue.description,
              })),
              medications: text(draft.medications),
              doctor_name: text(draft.doctor_name),
              doctor_mobile: text(draft.doctor_mobile),
              last_checkup_on: draft.last_checkup_on || null,
            })
            alerts.success('Health record saved')
            onClose()
          } catch (error) {
            const apiError = toApiError(error)
            setErrors(
              Object.fromEntries(apiError.fieldErrors.map((item) => [item.field, item.message]))
            )
            if (!apiError.fieldErrors.length) alerts.error(apiError.message)
          }
        }}
      >
        <FormField id='health-height' label='Height (cm)' error={errors.height_cm}>
          <Input
            id='health-height'
            inputMode='decimal'
            value={draft.height_cm}
            onChange={(event) => set('height_cm', event.target.value.replace(/[^\d.]/g, ''))}
          />
        </FormField>
        <FormField id='health-weight' label='Weight (kg)' error={errors.weight_kg}>
          <Input
            id='health-weight'
            inputMode='decimal'
            value={draft.weight_kg}
            onChange={(event) => set('weight_kg', event.target.value.replace(/[^\d.]/g, ''))}
          />
        </FormField>
        <FormField id='health-issues' label='Health issue(s)' className='sm:col-span-2'>
          <HealthIssuePicker values={issues} onChange={setIssues} />
        </FormField>
        <FormField id='health-medications' label='Medicines' error={errors.medications}>
          <Input
            id='health-medications'
            value={draft.medications}
            onChange={(event) => set('medications', event.target.value)}
          />
        </FormField>
        <FormField id='health-checkup' label='Last check-up' error={errors.last_checkup_on}>
          <Input
            id='health-checkup'
            type='date'
            value={draft.last_checkup_on}
            onChange={(event) => set('last_checkup_on', event.target.value)}
          />
        </FormField>
        <FormField id='health-doctor' label='Family doctor' error={errors.doctor_name}>
          <Input
            id='health-doctor'
            value={draft.doctor_name}
            maxLength={120}
            aria-invalid={Boolean(errors.doctor_name) || undefined}
            onChange={(event) => set('doctor_name', event.target.value)}
          />
        </FormField>
        <FormField id='health-doctor-mobile' label='Doctor mobile' error={errors.doctor_mobile}>
          <Input
            id='health-doctor-mobile'
            type='tel'
            inputMode='numeric'
            maxLength={10}
            value={draft.doctor_mobile}
            onChange={(event) =>
              set('doctor_mobile', event.target.value.replace(/\D/g, '').slice(-10))
            }
          />
        </FormField>
      </form>
    </AppModal>
  )
}

function HealthIssuePicker({
  values,
  onChange,
}: {
  values: StudentHealthIssue[]
  onChange: (values: StudentHealthIssue[]) => void
}) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query)
  const [options, setOptions] = useState<{ id: number; name: string; description: string | null }[]>([])
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [renaming, setRenaming] = useState<{ id: number; name: string; description: string | null } | null>(null)
  const [deleting, setDeleting] = useState<{ id: number; name: string } | null>(null)

  const refresh = () => recordsApi.healthIssues(debouncedQuery || undefined).then(setOptions)

  useEffect(() => {
    let active = true
    recordsApi.healthIssues(debouncedQuery || undefined).then((rows) => {
      if (active) setOptions(rows)
    })
    return () => {
      active = false
    }
  }, [debouncedQuery])

  const add = (issue: { id: number; name: string; description: string | null }) => {
    if (values.some((value) => value.health_issue_id === issue.id)) return
    onChange([
      ...values,
      { health_issue_id: issue.id, name: issue.name, issue_description: issue.description, description: null },
    ])
  }

  const createAndAdd = async (name: string) => {
    setCreating(true)
    try {
      const issue = await recordsApi.createHealthIssue(name)
      add(issue)
      alerts.success(`“${issue.name}” added to the health issues list`)
    } catch (error) {
      alerts.error(toApiError(error).message)
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className='grid gap-2'>
      <Combobox
        id='health-issue-picker'
        label='Health issue'
        placeholder='Search or add a health issue'
        options={options
          .filter((option) => !values.some((value) => value.health_issue_id === option.id))
          .map((option) => ({ value: String(option.id), label: option.name }))}
        onChange={(value) => {
          const option = options.find((item) => String(item.id) === value)
          if (option) add(option)
        }}
        onSearch={setQuery}
        onCreate={creating ? undefined : createAndAdd}
        highlightSelected={false}
        className='sm:w-full'
        rowActions={[
          {
            label: 'Edit',
            icon: EditIcon,
            onClick: (option) => {
              const issue = options.find((item) => String(item.id) === option.value)
              if (issue) setRenaming(issue)
            },
          },
          {
            label: 'Delete',
            icon: TrashIcon,
            tone: 'destructive',
            onClick: (option) => {
              const issue = options.find((item) => String(item.id) === option.value)
              if (issue) setDeleting(issue)
            },
          },
        ]}
      />
      {renaming && (
        <RenameHealthIssueModal
          issue={renaming}
          onClose={() => setRenaming(null)}
          onSaved={async () => {
            setRenaming(null)
            await refresh()
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? ''}?`}
        description='This removes it from the shared health issues list for every school. It cannot be mapped to any student right now to be deleted.'
        confirmText='Delete'
        destructive
        onConfirm={async () => {
          if (!deleting) return
          try {
            await recordsApi.removeHealthIssue(deleting.id)
            alerts.success(`${deleting.name} deleted`)
            await refresh()
          } catch (error) {
            alerts.error(toApiError(error).message)
          }
          setDeleting(null)
        }}
      />
      {values.length > 0 && (
        <ul className='grid gap-2'>
          {values.map((issue) => {
            const editing = editingId === issue.health_issue_id
            return (
              <li key={issue.health_issue_id} className='grid gap-2 rounded-lg border p-2.5'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge tone='info'>{issue.name}</Badge>
                  {!editing && issue.description && (
                    <span className='truncate text-sm text-muted-foreground'>{issue.description}</span>
                  )}
                  <span className='ml-auto flex gap-1'>
                    <Button
                      type='button'
                      size='icon-sm'
                      variant='outline'
                      aria-label={`Edit ${issue.name}`}
                      title='Edit'
                      className='size-8 border border-[#EDF0EE] bg-white text-[#3C4440] hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      onClick={() => setEditingId(editing ? null : issue.health_issue_id)}
                    >
                      <EditIcon className='size-4 stroke-[1.75]' />
                    </Button>
                    <Button
                      type='button'
                      size='icon-sm'
                      variant='outline'
                      aria-label={`Delete ${issue.name}`}
                      title='Delete'
                      className='size-8 border border-[#FDA29B] text-[#D92D20] bg-white hover:bg-rose-50 dark:border-rose-900 dark:bg-card dark:text-rose-400 dark:hover:bg-rose-950/50'
                      onClick={() => {
                        onChange(values.filter((value) => value.health_issue_id !== issue.health_issue_id))
                        if (editing) setEditingId(null)
                      }}
                    >
                      <TrashIcon className='size-4 stroke-[1.75]' />
                    </Button>
                  </span>
                </div>
                {editing && (
                  <Input
                    autoFocus
                    className='h-8'
                    placeholder='Description (optional)'
                    value={issue.description ?? ''}
                    onChange={(event) =>
                      onChange(
                        values.map((value) =>
                          value.health_issue_id === issue.health_issue_id
                            ? { ...value, description: event.target.value || null }
                            : value
                        )
                      )
                    }
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function RenameHealthIssueModal({
  issue,
  onClose,
  onSaved,
}: {
  issue: { id: number; name: string; description: string | null }
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(issue.name)
  const [description, setDescription] = useState(issue.description ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <AppModal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Edit ${issue.name}`}
      description='Changes apply everywhere this health issue is used.'
      formId='rename-health-issue-form'
      submitText='Save'
      loading={saving}
    >
      <form
        id='rename-health-issue-form'
        noValidate
        className='grid gap-4'
        onSubmit={async (event) => {
          event.preventDefault()
          if (name.trim().length < 2) {
            setError('Enter a name, at least 2 letters')
            return
          }
          setSaving(true)
          try {
            await recordsApi.updateHealthIssue(issue.id, name.trim(), description.trim() || null)
            alerts.success('Health issue updated')
            onSaved()
          } catch (caught) {
            setError(toApiError(caught).message)
          } finally {
            setSaving(false)
          }
        }}
      >
        <FormField id='health-issue-name' label='Name' required error={error ?? undefined}>
          <Input
            id='health-issue-name'
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>
        <FormField id='health-issue-description' label='Description' hint='Optional'>
          <Input
            id='health-issue-description'
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </FormField>
      </form>
    </AppModal>
  )
}

function VaccinationModal({
  studentId,
  vaccination,
  onClose,
}: {
  studentId: number
  vaccination?: Vaccination
  onClose: () => void
}) {
  const [draft, setDraft] = useState({
    vaccine: vaccination?.vaccine ?? '',
    dose: vaccination?.dose ?? '',
    given_on: vaccination?.given_on ?? '',
    due_on: vaccination?.due_on ?? '',
  })
  const [error, setError] = useState<string | null>(null)
  const save = useStudentMutation((input: VaccinationInput) =>
    vaccination
      ? recordsApi.updateVaccination(studentId, vaccination.id, input)
      : recordsApi.addVaccination(studentId, input)
  )
  return (
    <AppModal
      open
      onOpenChange={(open) => !open && onClose()}
      title={vaccination ? `Edit ${vaccination.vaccine}` : 'Add vaccination'}
      description='Leave “given on” empty for a dose that is still due.'
      formId='vaccination-form'
      submitText='Save'
      loading={save.isPending}
    >
      <form
        id='vaccination-form'
        noValidate
        className='grid gap-4 sm:grid-cols-2'
        onSubmit={async (event) => {
          event.preventDefault()
          if (draft.vaccine.trim().length < 2) {
            setError('Enter the vaccine name')
            return
          }
          try {
            await save.mutateAsync({
              vaccine: draft.vaccine.trim(),
              dose: draft.dose.trim() || null,
              given_on: draft.given_on || null,
              due_on: draft.due_on || null,
            })
            alerts.success('Vaccination saved')
            onClose()
          } catch (caught) {
            setError(toApiError(caught).message)
          }
        }}
      >
        <FormField id='vaccine-name' label='Vaccine' required error={error ?? undefined}>
          <Input
            id='vaccine-name'
            autoFocus
            placeholder='MMR'
            value={draft.vaccine}
            onChange={(event) => setDraft({ ...draft, vaccine: event.target.value })}
          />
        </FormField>
        <FormField id='vaccine-dose' label='Dose'>
          <Input
            id='vaccine-dose'
            placeholder='Booster'
            value={draft.dose}
            onChange={(event) => setDraft({ ...draft, dose: event.target.value })}
          />
        </FormField>
        <FormField id='vaccine-given' label='Given on'>
          <Input
            id='vaccine-given'
            type='date'
            value={draft.given_on}
            onChange={(event) => setDraft({ ...draft, given_on: event.target.value })}
          />
        </FormField>
        <FormField id='vaccine-due' label='Next dose due'>
          <Input
            id='vaccine-due'
            type='date'
            value={draft.due_on}
            onChange={(event) => setDraft({ ...draft, due_on: event.target.value })}
          />
        </FormField>
      </form>
    </AppModal>
  )
}
