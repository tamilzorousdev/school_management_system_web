import { useEffect, useState } from 'react'
import { Medal } from 'lucide-react'
import { DocumentTextIcon, EditIcon, EyeOffIcon, PlusIcon, TrashIcon, TrophyStarIcon } from '@/components/common/icon'
import { AppModal } from '@/components/common/app-modal'
import { Combobox } from '@/components/common/combobox'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { EmptyState, ErrorState } from '@/components/common/display'
import { FileSlot } from '@/features/inventory/components/asset-file-slot'
import { FormField } from '@/components/common/form-field'
import { SegmentedControl } from '@/components/common/segmented-control'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { openFile } from '@/lib/files'
import { formatDate } from '@/lib/format'
import {
  categoryLabel,
  levelLabel,
  levelTone,
  optionsOf,
  PARTICIPATION_LABELS,
  resultLabel,
  resultTone,
  scopeLabel,
  VENUE_LABELS,
} from '../achievement-labels'
import { useStudentMutation } from '../api'
import {
  recordsApi,
  useAchievements,
  type Achievement,
  type AchievementCategory,
  type AchievementInput,
  type AchievementLevel,
  type AchievementLevelOption,
  type AchievementOption,
  type AchievementResult,
  type AchievementResultOption,
  type EventScope,
  type Participation,
  type VenueType,
} from '../records-api'

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

export function AchievementsTab({
  studentId,
  canManage,
}: {
  studentId: number
  canManage: boolean
}) {
  const list = useAchievements(studentId)
  const [editing, setEditing] = useState<Achievement | 'new' | null>(null)
  const [removing, setRemoving] = useState<Achievement | null>(null)
  const remove = useStudentMutation((id: number) => recordsApi.removeAchievement(studentId, id))

  if (list.isError)
    return <ErrorState message={list.error.message} onRetry={() => list.refetch()} />
  if (!list.data) return <Skeleton className='h-60' />

  return (
    <div className='grid gap-3'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <p className='text-sm text-muted-foreground'>
          Awards, competitions and certificates. Parents see them in the Parent app and get a
          notification.
        </p>
        {canManage && (
          <Button variant='primary' size='sm' onClick={() => setEditing('new')}>
            <PlusIcon className='size-4 stroke-[1.75]' />
            Add achievement
          </Button>
        )}
      </div>
      {list.data.length === 0 ? (
        <EmptyState
          icon={TrophyStarIcon}
          title='No achievements yet'
          description='Add prizes, competition results and certificates. Teachers can add them from the Staff app too.'
          className='border-dashed'
        />
      ) : (
        <ul className='grid gap-3 sm:grid-cols-2' aria-label='Achievements'>
          {list.data.map((item) => (
            <li key={item.id} className='flex gap-3 rounded-xl border p-3'>
              <span className='grid size-10 shrink-0 place-items-center rounded-full bg-warning/10 text-warning'>
                <Medal className='size-5' />
              </span>
              <div className='grid min-w-0 flex-1 gap-1'>
                <span className='font-semibold'>{item.title}</span>
                <div className='flex flex-wrap items-center gap-1.5'>
                  <Badge tone='info'>{categoryLabel(item.category)}</Badge>
                  <Badge tone={levelTone(item.level)}>{levelLabel(item.level)} level</Badge>
                  <Badge tone={resultTone(item.result)}>{resultLabel(item.result)}</Badge>
                  <Badge tone='neutral'>{scopeLabel(item.event_scope)}</Badge>
                  {item.venue_type && <Badge tone='neutral'>{VENUE_LABELS[item.venue_type]}</Badge>}
                  {item.participation === 'team' && (
                    <Badge tone='neutral'>
                      {item.team_name ? `Team · ${item.team_name}` : 'Team'}
                    </Badge>
                  )}
                  {item.position && <Badge tone='warning'>{item.position}</Badge>}
                  <Badge tone='warning'>{item.points} pts</Badge>
                  {!item.visible_to_parent && (
                    <Badge tone='neutral'>
                      <EyeOffIcon className='size-3' />
                      Staff only
                    </Badge>
                  )}
                </div>
                {(item.prize_received || item.school_reward) && (
                  <dl className='grid gap-0.5 text-sm'>
                    {item.prize_received && (
                      <div className='flex gap-1.5'>
                        <dt className='text-muted-foreground'>Prize won:</dt>
                        <dd className='font-medium'>{item.prize_received}</dd>
                      </div>
                    )}
                    {item.school_reward && (
                      <div className='flex gap-1.5'>
                        <dt className='text-muted-foreground'>From school:</dt>
                        <dd className='font-medium'>{item.school_reward}</dd>
                      </div>
                    )}
                  </dl>
                )}
                {item.description && <p className='text-sm'>{item.description}</p>}
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <span className='text-xs text-muted-foreground'>
                    {formatDate(item.achieved_on)}
                    {item.added_by ? ` · ${item.added_by.name}` : ''}
                  </span>
                    <span className='flex gap-1.5'>
                      {item.file && (
                        <Button
                          size='icon-sm'
                          variant='outline'
                          aria-label={`Open certificate of ${item.title}`}
                          title='Open certificate'
                          className='size-8 border border-[#EDF0EE] bg-white text-[#3C4440] hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                          onClick={() =>
                            void openFile(`/files/${item.file!.id}/content`).catch((error: unknown) =>
                              alerts.error(toApiError(error).message)
                            )
                          }
                        >
                          <DocumentTextIcon className='size-4 stroke-[1.75]' />
                        </Button>
                      )}
                      {canManage && (
                        <>
                          <Button
                            size='icon-sm'
                            variant='outline'
                            aria-label={`Edit ${item.title}`}
                            title='Edit'
                            className='size-8 border border-[#EDF0EE] bg-white text-[#3C4440] hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                            onClick={() => setEditing(item)}
                          >
                            <EditIcon className='size-4 stroke-[1.75]' />
                          </Button>
                          <Button
                            size='icon-sm'
                            variant='outline'
                            aria-label={`Delete ${item.title}`}
                            title='Delete'
                            className='size-8 border border-[#FDA29B] text-[#D92D20] bg-white hover:bg-rose-50 dark:border-rose-900 dark:bg-card dark:text-rose-400 dark:hover:bg-rose-950/50'
                            onClick={() => setRemoving(item)}
                          >
                            <TrashIcon className='size-4 stroke-[1.75]' />
                          </Button>
                        </>
                      )}
                    </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <AchievementModal
          studentId={studentId}
          achievement={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title='Delete this achievement?'
        description='Parents will no longer see it.'
        confirmText='Delete'
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          if (!removing) return
          try {
            await remove.mutateAsync(removing.id)
            alerts.success('Achievement deleted')
          } catch (error) {
            alerts.error(toApiError(error).message)
          }
          setRemoving(null)
        }}
      />
    </div>
  )
}

function AchievementModal({
  studentId,
  achievement,
  onClose,
}: {
  studentId: number
  achievement?: Achievement
  onClose: () => void
}) {
  const [draft, setDraft] = useState({
    title: achievement?.title ?? '',
    category: achievement?.category ?? ('competition' as AchievementCategory),
    level: achievement?.level ?? ('school' as AchievementLevel),
    result: achievement?.result ?? ('participated' as AchievementResult),
    event_scope: achievement?.event_scope ?? ('in_school' as EventScope),
    venue_type: achievement?.venue_type ?? (null as VenueType | null),
    participation: achievement?.participation ?? ('individual' as Participation),
    team_name: achievement?.team_name ?? '',
    prize_received: achievement?.prize_received ?? '',
    school_reward: achievement?.school_reward ?? '',
    position: achievement?.position ?? '',
    achieved_on: achievement?.achieved_on ?? today(),
    description: achievement?.description ?? '',
    visible_to_parent: achievement?.visible_to_parent ?? true,
  })
  const [file, setFile] = useState<{ id: number; name: string } | null>(
    achievement?.file ? { id: achievement.file.id, name: achievement.file.name } : null
  )
  const [uploading, setUploading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useStudentMutation((input: AchievementInput) =>
    achievement
      ? recordsApi.updateAchievement(studentId, achievement.id, input)
      : recordsApi.addAchievement(studentId, input)
  )
  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
  }

  return (
    <AppModal
      open
      onOpenChange={(open) => !open && onClose()}
      title={achievement ? 'Edit achievement' : 'Add achievement'}
      formId='achievement-form'
      submitText='Save'
      loading={save.isPending || uploading}
      size='lg'
    >
      <form
        id='achievement-form'
        noValidate
        className='grid gap-4 sm:grid-cols-2'
        onSubmit={async (event) => {
          event.preventDefault()
          const next: Record<string, string> = {}
          if (draft.title.trim().length < 3)
            next.title = 'Enter the achievement, at least 3 letters'
          if (!draft.achieved_on) next.achieved_on = 'Choose the date'
          if (draft.achieved_on > today()) next.achieved_on = 'The date cannot be in the future'
          if (draft.category === 'sports' && !draft.venue_type)
            next.venue_type = 'Choose indoor or outdoor for a sports achievement'
          if (Object.keys(next).length) {
            setErrors(next)
            return
          }
          try {
            await save.mutateAsync({
              title: draft.title.trim(),
              category: draft.category,
              level: draft.level,
              result: draft.result,
              event_scope: draft.event_scope,
              venue_type: draft.venue_type,
              participation: draft.participation,
              team_name: draft.participation === 'team' ? draft.team_name.trim() || null : null,
              prize_received: draft.prize_received.trim() || null,
              school_reward: draft.school_reward.trim() || null,
              position: draft.position.trim() || null,
              achieved_on: draft.achieved_on,
              description: draft.description.trim() || null,
              file_id: file?.id ?? null,
              visible_to_parent: draft.visible_to_parent,
            })
            alerts.success(achievement ? 'Achievement saved' : 'Achievement added')
            onClose()
          } catch (caught) {
            const apiError = toApiError(caught)
            if (apiError.fieldErrors.length) {
              setErrors(
                Object.fromEntries(apiError.fieldErrors.map((item) => [item.field, item.message]))
              )
            } else {
              alerts.error(apiError.message)
            }
          }
        }}
      >
        <FormField
          id='achievement-title'
          label='Achievement'
          required
          error={errors.title}
          className='sm:col-span-2'
        >
          <Input
            id='achievement-title'
            maxLength={120}
            placeholder='Inter-school football tournament'
            value={draft.title}
            onChange={(event) => set('title', event.target.value)}
            aria-invalid={Boolean(errors.title) || undefined}
          />
        </FormField>
        <FormField id='achievement-category' label='Category' required>
          <SearchOrAddPicker
            id='achievement-category'
            label='Category'
            value={draft.category}
            search={recordsApi.achievementCategories}
            create={recordsApi.createAchievementCategory}
            onChange={(name) => set('category', name as AchievementCategory)}
          />
        </FormField>
        <FormField id='achievement-level' label='Level' required>
          <LevelPicker
            id='achievement-level'
            value={draft.level}
            onChange={(name) => set('level', name as AchievementLevel)}
          />
        </FormField>
        <FormField id='achievement-result' label='Result' required>
          <ResultPicker
            id='achievement-result'
            value={draft.result}
            onChange={(name) => set('result', name as AchievementResult)}
          />
        </FormField>
        <FormField id='achievement-scope' label='Event' required>
          <SearchOrAddPicker
            id='achievement-scope'
            label='Event'
            value={draft.event_scope}
            search={recordsApi.achievementEventScopes}
            create={recordsApi.createAchievementEventScope}
            onChange={(name) => set('event_scope', name as EventScope)}
          />
        </FormField>
        {draft.category === 'sports' && (
          <FormField
            id='achievement-venue'
            label='Indoor or outdoor'
            required
            error={errors.venue_type}
          >
            <SegmentedControl
              label='Indoor or outdoor'
              value={draft.venue_type ?? ''}
              onChange={(value) => set('venue_type', value as VenueType)}
              options={optionsOf(VENUE_LABELS)}
              className='w-fit'
            />
          </FormField>
        )}
        <FormField id='achievement-participation' label='Took part as'>
          <SegmentedControl
            label='Took part as'
            value={draft.participation}
            onChange={(value) => set('participation', value as Participation)}
            options={optionsOf(PARTICIPATION_LABELS)}
            className='w-fit'
          />
        </FormField>
        {draft.participation === 'team' && (
          <FormField id='achievement-team' label='Team name' hint='Optional'>
            <Input
              id='achievement-team'
              maxLength={80}
              placeholder='School U-14 football team'
              value={draft.team_name}
              onChange={(event) => set('team_name', event.target.value)}
            />
          </FormField>
        )}
        <FormField id='achievement-prize' label='Prize won' hint='Optional, what the event gave'>
          <Input
            id='achievement-prize'
            maxLength={120}
            placeholder='Gold medal and ₹2,000'
            value={draft.prize_received}
            onChange={(event) => set('prize_received', event.target.value)}
          />
        </FormField>
        <FormField id='achievement-reward' label='Prize from school' hint='Optional'>
          <Input
            id='achievement-reward'
            maxLength={120}
            placeholder='Trophy at the annual day'
            value={draft.school_reward}
            onChange={(event) => set('school_reward', event.target.value)}
          />
        </FormField>
        <FormField id='achievement-position' label='Position' hint='Optional, like 1st of 40 teams'>
          <Input
            id='achievement-position'
            maxLength={30}
            value={draft.position}
            onChange={(event) => set('position', event.target.value)}
          />
        </FormField>
        <FormField id='achievement-date' label='Date' required error={errors.achieved_on}>
          <Input
            id='achievement-date'
            type='date'
            max={today()}
            value={draft.achieved_on}
            onChange={(event) => set('achieved_on', event.target.value)}
            aria-invalid={Boolean(errors.achieved_on) || undefined}
          />
        </FormField>
        <FormField id='achievement-description' label='Details' className='sm:col-span-2'>
          <Input
            id='achievement-description'
            maxLength={500}
            placeholder='Optional'
            value={draft.description}
            onChange={(event) => set('description', event.target.value)}
          />
        </FormField>
        <FormField
          id='achievement-file'
          label='Certificate or photo'
          hint='PDF or image, optional'
          error={errors.file_id}
        >
          <FileSlot
            id='achievement-file'
            purpose='achievement'
            accept='application/pdf,image/*'
            kind='document'
            value={file}
            onChange={setFile}
            onBusyChange={setUploading}
          />
        </FormField>
        <FormField id='achievement-visible' label='Show to parents'>
          <div className='flex h-9 items-center gap-2'>
            <Switch
              id='achievement-visible'
              checked={draft.visible_to_parent}
              onCheckedChange={(checked) => set('visible_to_parent', checked)}
            />
            <span className='text-sm text-muted-foreground'>
              {draft.visible_to_parent ? 'Parents see it and get a notification' : 'Staff only'}
            </span>
          </div>
        </FormField>
      </form>
    </AppModal>
  )
}

function SearchOrAddPicker({
  id,
  label,
  value,
  search,
  create,
  onChange,
}: {
  id: string
  label: string
  value: string
  search: (query?: string) => Promise<AchievementOption[]>
  create: (name: string) => Promise<AchievementOption>
  onChange: (name: string) => void
}) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query)
  const [options, setOptions] = useState<AchievementOption[]>([])
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let active = true
    search(debouncedQuery || undefined).then((rows) => {
      if (active) setOptions(rows)
    })
    return () => {
      active = false
    }
  }, [debouncedQuery, search])

  const createAndSelect = async (name: string) => {
    setCreating(true)
    try {
      const option = await create(name)
      onChange(option.name)
      alerts.success(`“${option.name}” added`)
    } catch (error) {
      alerts.error(toApiError(error).message)
    } finally {
      setCreating(false)
    }
  }

  const current = options.find((option) => option.name === value)

  return (
    <Combobox
      id={id}
      label={label}
      placeholder={`Search or add ${label.toLowerCase()}`}
      value={value || undefined}
      options={[
        ...(value && !current ? [{ value, label: value }] : []),
        ...options.map((option) => ({ value: option.name, label: option.name })),
      ]}
      onChange={(next) => next && onChange(next)}
      onSearch={setQuery}
      onCreate={creating ? undefined : createAndSelect}
      highlightSelected={false}
      className='sm:w-full'
    />
  )
}

function LevelPicker({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (name: string) => void
}) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query)
  const [options, setOptions] = useState<AchievementLevelOption[]>([])
  const [pendingName, setPendingName] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    recordsApi.achievementLevels(debouncedQuery || undefined).then((rows) => {
      if (active) setOptions(rows)
    })
    return () => {
      active = false
    }
  }, [debouncedQuery])

  const current = options.find((option) => option.name === value)

  return (
    <>
      <Combobox
        id={id}
        label='Level'
        placeholder='Search or add a level'
        value={value || undefined}
        options={[
          ...(value && !current ? [{ value, label: value }] : []),
          ...options.map((option) => ({ value: option.name, label: option.name })),
        ]}
        onChange={(next) => next && onChange(next)}
        onSearch={setQuery}
        onCreate={setPendingName}
        highlightSelected={false}
        className='sm:w-full'
      />
      {pendingName && (
        <NewLevelModal
          name={pendingName}
          onClose={() => setPendingName(null)}
          onCreated={(name) => {
            onChange(name)
            setPendingName(null)
          }}
        />
      )}
    </>
  )
}

function NewLevelModal({
  name,
  onClose,
  onCreated,
}: {
  name: string
  onClose: () => void
  onCreated: (name: string) => void
}) {
  const [points, setPoints] = useState('')
  const [order, setOrder] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <AppModal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Add level “${name}”`}
      description='Points feed the achievement’s score; rank places it on the leaderboard’s best-level, higher outranks lower.'
      formId='new-level-form'
      submitText='Add'
      loading={saving}
    >
      <form
        id='new-level-form'
        noValidate
        className='grid gap-4 sm:grid-cols-2'
        onSubmit={async (event) => {
          event.preventDefault()
          const pointsValue = Number(points)
          const sortOrder = Number(order)
          if (!points || pointsValue < 1 || pointsValue > 100) {
            setError('Enter a points value from 1 to 100')
            return
          }
          if (!order || sortOrder < 1 || sortOrder > 100) {
            setError('Enter a rank from 1 to 100')
            return
          }
          setSaving(true)
          try {
            const option = await recordsApi.createAchievementLevel(name, pointsValue, sortOrder)
            alerts.success(`“${option.name}” added`)
            onCreated(option.name)
          } catch (caught) {
            setError(toApiError(caught).message)
          } finally {
            setSaving(false)
          }
        }}
      >
        <FormField id='new-level-points' label='Points' required error={error ?? undefined}>
          <Input
            id='new-level-points'
            type='number'
            min={1}
            max={100}
            value={points}
            onChange={(event) => setPoints(event.target.value)}
          />
        </FormField>
        <FormField id='new-level-order' label='Rank (higher outranks lower)' required>
          <Input
            id='new-level-order'
            type='number'
            min={1}
            max={100}
            value={order}
            onChange={(event) => setOrder(event.target.value)}
          />
        </FormField>
      </form>
    </AppModal>
  )
}

function ResultPicker({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (name: string) => void
}) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query)
  const [options, setOptions] = useState<AchievementResultOption[]>([])
  const [pendingName, setPendingName] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    recordsApi.achievementResults(debouncedQuery || undefined).then((rows) => {
      if (active) setOptions(rows)
    })
    return () => {
      active = false
    }
  }, [debouncedQuery])

  const current = options.find((option) => option.name === value)

  return (
    <>
      <Combobox
        id={id}
        label='Result'
        placeholder='Search or add a result'
        value={value || undefined}
        options={[
          ...(value && !current ? [{ value, label: value }] : []),
          ...options.map((option) => ({ value: option.name, label: option.name })),
        ]}
        onChange={(next) => next && onChange(next)}
        onSearch={setQuery}
        onCreate={setPendingName}
        highlightSelected={false}
        className='sm:w-full'
      />
      {pendingName && (
        <NewResultModal
          name={pendingName}
          onClose={() => setPendingName(null)}
          onCreated={(name) => {
            onChange(name)
            setPendingName(null)
          }}
        />
      )}
    </>
  )
}

function NewResultModal({
  name,
  onClose,
  onCreated,
}: {
  name: string
  onClose: () => void
  onCreated: (name: string) => void
}) {
  const [points, setPoints] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <AppModal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Add result “${name}”`}
      description='Points multiply the level’s points to work out the final score.'
      formId='new-result-form'
      submitText='Add'
      loading={saving}
    >
      <form
        id='new-result-form'
        noValidate
        className='grid gap-4'
        onSubmit={async (event) => {
          event.preventDefault()
          const pointsValue = Number(points)
          if (!points || pointsValue < 1 || pointsValue > 20) {
            setError('Enter a points value from 1 to 20')
            return
          }
          setSaving(true)
          try {
            const option = await recordsApi.createAchievementResult(name, pointsValue)
            alerts.success(`“${option.name}” added`)
            onCreated(option.name)
          } catch (caught) {
            setError(toApiError(caught).message)
          } finally {
            setSaving(false)
          }
        }}
      >
        <FormField id='new-result-points' label='Points' required error={error ?? undefined}>
          <Input
            id='new-result-points'
            type='number'
            min={1}
            max={20}
            value={points}
            onChange={(event) => setPoints(event.target.value)}
          />
        </FormField>
      </form>
    </AppModal>
  )
}
