import { useState } from 'react'
import { Calculator, Check, CheckCircle2, Eye, FileSpreadsheet, Plus, Sliders, Sparkles } from 'lucide-react'
import { ErrorState } from '@/components/common/display'
import { TrashIcon } from '@/components/common/icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import {
  useActiveGradingScale,
  useGradingScales,
  useSaveGradingScale,
  useSetDefaultGradingScale,
  type ActiveGradingScale,
  type GradingScale,
  type GradingTier,
} from '../api'
import { evaluateGradeFromTiers, sortGradingTiers } from '../labels'

const PRESETS: Record<string, { name: string; tiers: GradingTier[] }> = {
  CBSE: {
    name: 'CBSE Standard 8-Tier Scale',
    tiers: [
      { grade: 'A1', min_percentage: 91, max_percentage: 100, grade_point: 10.0, description: 'Outstanding' },
      { grade: 'A2', min_percentage: 81, max_percentage: 90, grade_point: 9.0, description: 'Excellent' },
      { grade: 'B1', min_percentage: 71, max_percentage: 80, grade_point: 8.0, description: 'Very Good' },
      { grade: 'B2', min_percentage: 61, max_percentage: 70, grade_point: 7.0, description: 'Good' },
      { grade: 'C1', min_percentage: 51, max_percentage: 60, grade_point: 6.0, description: 'Above Average' },
      { grade: 'C2', min_percentage: 41, max_percentage: 50, grade_point: 5.0, description: 'Average' },
      { grade: 'D', min_percentage: 33, max_percentage: 40, grade_point: 4.0, description: 'Pass' },
      { grade: 'E', min_percentage: 0, max_percentage: 32, grade_point: 0.0, description: 'Needs Improvement / Fail' },
    ],
  },
  STATE_60_40: {
    name: 'State Board 60:40 CCE Scale (Written 60% + FA 40%)',
    tiers: [
      { grade: 'A1', min_percentage: 91, max_percentage: 100, grade_point: 10.0, description: 'Outstanding (91-100 Final Total)' },
      { grade: 'A2', min_percentage: 81, max_percentage: 90, grade_point: 9.0, description: 'Excellent (81-90 Final Total)' },
      { grade: 'B1', min_percentage: 71, max_percentage: 80, grade_point: 8.0, description: 'Very Good (71-80 Final Total)' },
      { grade: 'B2', min_percentage: 61, max_percentage: 70, grade_point: 7.0, description: 'Good (61-70 Final Total)' },
      { grade: 'C1', min_percentage: 51, max_percentage: 60, grade_point: 6.0, description: 'Above Average (51-60 Final Total)' },
      { grade: 'C2', min_percentage: 41, max_percentage: 50, grade_point: 5.0, description: 'Average (41-50 Final Total)' },
      { grade: 'D', min_percentage: 35, max_percentage: 40, grade_point: 4.0, description: 'Pass (35-40 Final Total)' },
      { grade: 'E', min_percentage: 0, max_percentage: 34, grade_point: 0.0, description: 'Needs Improvement / Fail (< 35)' },
    ],
  },
  STATE: {
    name: 'State Board Standard Scale',
    tiers: [
      { grade: 'A+', min_percentage: 80, max_percentage: 100, grade_point: 10.0, description: 'Distinction' },
      { grade: 'A', min_percentage: 60, max_percentage: 79, grade_point: 8.0, description: 'First Class' },
      { grade: 'B', min_percentage: 50, max_percentage: 59, grade_point: 6.0, description: 'Second Class' },
      { grade: 'C', min_percentage: 35, max_percentage: 49, grade_point: 4.0, description: 'Third Class / Pass' },
      { grade: 'Fail', min_percentage: 0, max_percentage: 34, grade_point: 0.0, description: 'Needs Improvement / Fail' },
    ],
  },
  STATE_FA_A: {
    name: 'State Board FA(a) (Activity & Projects - 20 Marks)',
    tiers: [
      { grade: 'O', min_percentage: 90, max_percentage: 100, grade_point: 10.0, description: 'Outstanding (18-20 Marks) - CCE Tool 1 & 2' },
      { grade: 'A', min_percentage: 75, max_percentage: 89, grade_point: 8.5, description: 'Very Good (15-17.5 Marks) - CCE Tool 1 & 2' },
      { grade: 'B', min_percentage: 60, max_percentage: 74, grade_point: 7.0, description: 'Good (12-14.5 Marks) - CCE Tool 1 & 2' },
      { grade: 'C', min_percentage: 35, max_percentage: 59, grade_point: 5.0, description: 'Pass (7-11.5 Marks) - CCE Tool 1 & 2' },
      { grade: 'D', min_percentage: 0, max_percentage: 34, grade_point: 0.0, description: 'Needs Improvement (0-6.5 Marks)' },
    ],
  },
  STATE_FA_B: {
    name: 'State Board FA(b) (Slip Test & Assignments - 20 Marks)',
    tiers: [
      { grade: 'O', min_percentage: 90, max_percentage: 100, grade_point: 10.0, description: 'Outstanding (18-20 Marks) - CCE Tool 3 & 4' },
      { grade: 'A', min_percentage: 75, max_percentage: 89, grade_point: 8.5, description: 'Very Good (15-17.5 Marks) - CCE Tool 3 & 4' },
      { grade: 'B', min_percentage: 60, max_percentage: 74, grade_point: 7.0, description: 'Good (12-14.5 Marks) - CCE Tool 3 & 4' },
      { grade: 'C', min_percentage: 35, max_percentage: 59, grade_point: 5.0, description: 'Pass (7-11.5 Marks) - CCE Tool 3 & 4' },
      { grade: 'D', min_percentage: 0, max_percentage: 34, grade_point: 0.0, description: 'Needs Improvement (0-6.5 Marks)' },
    ],
  },
  ICSE: {
    name: 'ICSE 8-Point Scale',
    tiers: [
      { grade: '1', min_percentage: 90, max_percentage: 100, grade_point: 10.0, description: 'Outstanding' },
      { grade: '2', min_percentage: 80, max_percentage: 89, grade_point: 9.0, description: 'Very Good' },
      { grade: '3', min_percentage: 70, max_percentage: 79, grade_point: 8.0, description: 'Good' },
      { grade: '4', min_percentage: 60, max_percentage: 69, grade_point: 7.0, description: 'Satisfactory' },
      { grade: '5', min_percentage: 50, max_percentage: 59, grade_point: 6.0, description: 'Fair' },
      { grade: '6', min_percentage: 40, max_percentage: 49, grade_point: 5.0, description: 'Pass' },
      { grade: '7', min_percentage: 33, max_percentage: 39, grade_point: 4.0, description: 'Borderline Pass' },
      { grade: '8', min_percentage: 0, max_percentage: 32, grade_point: 0.0, description: 'Fail' },
    ],
  },
}

interface EditableTier {
  grade: string
  min_percentage: number | ''
  max_percentage: number | ''
  grade_point?: number | ''
  description?: string
}

interface GradingTabProps {
  canManage: boolean
}

type BoardKey = 'CBSE' | 'STATE_60_40' | 'STATE' | 'STATE_FA_A' | 'STATE_FA_B' | 'ICSE' | 'CUSTOM'

function normalizeBoard(board: string | undefined): BoardKey {
  const upper = (board ?? '').toUpperCase()
  if (
    upper === 'CBSE' ||
    upper === 'STATE_60_40' ||
    upper === 'STATE' ||
    upper === 'STATE_FA_A' ||
    upper === 'STATE_FA_B' ||
    upper === 'ICSE' ||
    upper === 'CUSTOM'
  ) {
    return upper
  }
  return 'CUSTOM'
}

function tierSignature(tiers: GradingTier[]) {
  return tiers
    .map((t) => `${t.grade}:${t.min_percentage}:${t.max_percentage}:${t.grade_point ?? ''}:${t.description ?? ''}`)
    .join('|')
}

function editableSignature(name: string, board: string, tiers: EditableTier[]) {
  return `${name.trim()}::${board}::${tiers
    .map((t) => `${t.grade.trim()}:${t.min_percentage}:${t.max_percentage}:${t.grade_point ?? ''}:${(t.description ?? '').trim()}`)
    .join('|')}`
}

export function GradingTab({ canManage }: GradingTabProps) {
  const scalesQuery = useGradingScales()
  const activeQuery = useActiveGradingScale()
  const [inspectedId, setInspectedId] = useState<number | null>(null)

  if (activeQuery.isError) {
    return (
      <Card>
        <ErrorState message={activeQuery.error.message} onRetry={() => void activeQuery.refetch()} />
      </Card>
    )
  }

  if (activeQuery.isPending && !activeQuery.data) {
    return (
      <div className='space-y-4'>
        <Skeleton className='h-24 w-full rounded-xl' />
        <Skeleton className='h-96 w-full rounded-xl' />
      </div>
    )
  }

  const scales = scalesQuery.data ?? []
  const activeScale = activeQuery.data
  const inspectedScale = inspectedId !== null ? scales.find((s) => s.id === inspectedId) : undefined

  const initialSource = inspectedScale
    ? {
        board: inspectedScale.board,
        name: inspectedScale.name,
        tiers: inspectedScale.tiers,
        isCustom: true,
        isDefault: inspectedScale.is_default,
      }
    : activeScale
      ? {
          board: activeScale.board,
          name: activeScale.name,
          tiers: activeScale.tiers,
          isCustom: activeScale.source === 'custom',
          isDefault: true,
        }
      : {
          board: 'CBSE',
          name: PRESETS.CBSE.name,
          tiers: PRESETS.CBSE.tiers,
          isCustom: false,
          isDefault: true,
        }

  const editorKey = inspectedScale
    ? `saved-${inspectedScale.id}-${inspectedScale.board}-${inspectedScale.name}-${inspectedScale.is_default}-${tierSignature(inspectedScale.tiers)}`
    : activeScale
      ? `active-${activeScale.source}-${activeScale.scale_id ?? activeScale.board}-${activeScale.name}-${tierSignature(activeScale.tiers)}`
      : 'fallback'

  return (
    <GradingScaleEditor
      key={editorKey}
      canManage={canManage}
      scales={scales}
      activeScale={activeScale}
      initialSource={initialSource}
      onInspectScale={(id) => setInspectedId(id)}
      onScaleSaved={(savedId, makeDefault) => setInspectedId(makeDefault ? null : savedId)}
      onResetToActive={() => setInspectedId(null)}
    />
  )
}

function GradingScaleEditor({
  canManage,
  scales,
  activeScale,
  initialSource,
  onInspectScale,
  onScaleSaved,
  onResetToActive,
}: {
  canManage: boolean
  scales: GradingScale[]
  activeScale?: ActiveGradingScale
  initialSource: {
    board: string
    name: string
    tiers: GradingTier[]
    isCustom: boolean
    isDefault: boolean
  }
  onInspectScale: (id: number) => void
  onScaleSaved: (scaleId: number, makeDefault: boolean) => void
  onResetToActive: () => void
}) {
  const saveMutation = useSaveGradingScale()
  const setDefaultMutation = useSetDefaultGradingScale()

  const initialBoard = normalizeBoard(initialSource.board)
  const initialTiers: EditableTier[] = sortGradingTiers(
    initialSource.tiers.map((t) => ({
      grade: t.grade,
      min_percentage: t.min_percentage,
      max_percentage: t.max_percentage,
      grade_point: t.grade_point ?? '',
      description: t.description ?? '',
    }))
  )

  const [selectedBoard, setSelectedBoard] = useState<BoardKey>(initialBoard)
  const [scaleName, setScaleName] = useState(initialSource.name)
  const [tiers, setTiers] = useState<EditableTier[]>(() => initialTiers)
  const isDirty =
    editableSignature(scaleName, selectedBoard, tiers) !==
    editableSignature(initialSource.name, initialBoard, initialTiers)

  const [testPercent, setTestPercent] = useState<number>(78)
  const evaluatedGrade = evaluateGradeFromTiers(testPercent, tiers)

  const [writtenMarks, setWrittenMarks] = useState<number>(80)
  const [faaMarks, setFaaMarks] = useState<number>(18)
  const [fabMarks, setFabMarks] = useState<number>(17)

  const scaledWritten = Math.round((writtenMarks / 100) * 60 * 10) / 10
  const finalCceTotal = Math.min(100, Math.round((scaledWritten + faaMarks + fabMarks) * 10) / 10)
  const evaluatedCceGrade = evaluateGradeFromTiers(finalCceTotal, tiers)

  const handleSelectPreset = (board: 'CBSE' | 'STATE_60_40' | 'STATE' | 'STATE_FA_A' | 'STATE_FA_B' | 'ICSE') => {
    setSelectedBoard(board)
    setScaleName(PRESETS[board].name)
    setTiers(sortGradingTiers([...PRESETS[board].tiers]))
  }

  const handleUpdateTier = (idx: number, field: keyof EditableTier, value: string | number) => {
    setTiers((prev) => {
      const copy = [...prev]
      copy[idx] = { ...copy[idx], [field]: value }
      return copy
    })
    setSelectedBoard('CUSTOM')
  }

  const handleAddTier = () => {
    setTiers((prev) => [
      ...prev,
      { grade: '', min_percentage: '', max_percentage: '', grade_point: '', description: '' },
    ])
    setSelectedBoard('CUSTOM')
  }

  const handleRemoveTier = (idx: number) => {
    if (tiers.length <= 1) return
    setTiers((prev) => prev.filter((_, i) => i !== idx))
    setSelectedBoard('CUSTOM')
  }

  const handleSaveScale = async (makeDefault: boolean) => {
    const trimmedName = scaleName.trim()
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      alerts.error('Scale name must be between 2 and 80 characters')
      return
    }
    const invalidTier = tiers.find(
      (t) =>
        !t.grade.trim() ||
        t.min_percentage === '' ||
        t.max_percentage === '' ||
        Number.isNaN(t.min_percentage) ||
        Number.isNaN(t.max_percentage) ||
        t.min_percentage < 0 ||
        t.max_percentage > 100 ||
        t.min_percentage > t.max_percentage
    )
    if (invalidTier) {
      alerts.error('Check each grade row: grade name is required and Min % must be ≤ Max % (0–100)')
      return
    }
    const minSet = new Set<number>()
    for (const tier of tiers) {
      const minVal = Number(tier.min_percentage)
      if (minSet.has(minVal)) {
        alerts.error(`Two grade tiers cannot share the same Min % (${minVal}%)`)
        return
      }
      minSet.add(minVal)
    }
    const sortedTiers = sortGradingTiers(
      tiers.map((t) => ({
        grade: t.grade.trim(),
        min_percentage: Number(t.min_percentage),
        max_percentage: Number(t.max_percentage),
        grade_point:
          t.grade_point === '' || t.grade_point === undefined || Number.isNaN(Number(t.grade_point))
            ? 0
            : Number(t.grade_point),
        description: t.description?.trim() ?? '',
      }))
    )
    const nextIsDefault = makeDefault || initialSource.isDefault
    try {
      const saved = await saveMutation.mutateAsync({
        board: selectedBoard,
        name: trimmedName,
        is_default: nextIsDefault,
        tiers: sortedTiers,
      })
      onScaleSaved(saved.id, nextIsDefault)
      alerts.success('Grading scale saved successfully')
    } catch (err) {
      alerts.error(toApiError(err).message)
    }
  }

  return (
    <div className='space-y-8'>
      {/* 1. Header Card */}
      <Card className='p-5 shadow-sm'>
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div className='flex items-center gap-3'>
            <Sliders className='h-6 w-6 text-emerald-600' />
            <div>
              <h2 className='text-lg font-semibold text-gray-900'>Grading Scales & Assessment Rules</h2>
              <p className='text-xs text-gray-500'>
                Configure State Board 60:40 CCE, CBSE 8-tier, ICSE, or Custom grading cutoffs.
              </p>
            </div>
          </div>

          {canManage && (
            <Button
              onClick={() => void handleSaveScale(true)}
              disabled={saveMutation.isPending}
              className='bg-emerald-600 text-white hover:bg-emerald-700'
            >
              <Check className='mr-1.5 h-4 w-4' /> Save as School Default
            </Button>
          )}
        </div>
      </Card>

      {/* 2. Board Presets Quick Bar */}
      <div className='space-y-3'>
        <div className='flex items-center justify-between'>
          <label className='text-sm font-semibold text-gray-800'>Choose Assessment Board Preset</label>
          <span className='text-xs text-gray-500'>Click a preset to quickly load board standard tiers</span>
        </div>

        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6'>
          <Card
            onClick={() => handleSelectPreset('STATE_60_40')}
            className={`p-3.5 cursor-pointer border-2 transition-all hover:border-emerald-500 ${
              selectedBoard === 'STATE_60_40' ? 'border-emerald-600 bg-emerald-50/40 shadow-sm' : 'border-gray-200'
            }`}
          >
            <div className='flex items-center justify-between'>
              <h4 className='font-semibold text-gray-900 text-xs sm:text-sm'>State CCE 60:40</h4>
              {selectedBoard === 'STATE_60_40' && <CheckCircle2 className='h-4 w-4 text-emerald-600' />}
            </div>
            <p className='mt-1 text-[11px] text-gray-500'>Written 60% + FA(a) 20m + FA(b) 20m = 100m</p>
          </Card>

          <Card
            onClick={() => handleSelectPreset('STATE')}
            className={`p-3.5 cursor-pointer border-2 transition-all hover:border-emerald-500 ${
              selectedBoard === 'STATE' ? 'border-emerald-600 bg-emerald-50/40 shadow-sm' : 'border-gray-200'
            }`}
          >
            <div className='flex items-center justify-between'>
              <h4 className='font-semibold text-gray-900 text-xs sm:text-sm'>State Board Standard</h4>
              {selectedBoard === 'STATE' && <CheckCircle2 className='h-4 w-4 text-emerald-600' />}
            </div>
            <p className='mt-1 text-[11px] text-gray-500'>A+ (80+) down to Fail (&lt; 35) - Built-in State</p>
          </Card>

          <Card
            onClick={() => handleSelectPreset('STATE_FA_A')}
            className={`p-3.5 cursor-pointer border-2 transition-all hover:border-emerald-500 ${
              selectedBoard === 'STATE_FA_A' ? 'border-emerald-600 bg-emerald-50/40 shadow-sm' : 'border-gray-200'
            }`}
          >
            <div className='flex items-center justify-between'>
              <h4 className='font-semibold text-gray-900 text-xs sm:text-sm'>State FA(a) (20m)</h4>
              {selectedBoard === 'STATE_FA_A' && <CheckCircle2 className='h-4 w-4 text-emerald-600' />}
            </div>
            <p className='mt-1 text-[11px] text-gray-500'>Activities, Projects & Reflections (Tools 1 & 2)</p>
          </Card>

          <Card
            onClick={() => handleSelectPreset('STATE_FA_B')}
            className={`p-3.5 cursor-pointer border-2 transition-all hover:border-emerald-500 ${
              selectedBoard === 'STATE_FA_B' ? 'border-emerald-600 bg-emerald-50/40 shadow-sm' : 'border-gray-200'
            }`}
          >
            <div className='flex items-center justify-between'>
              <h4 className='font-semibold text-gray-900 text-xs sm:text-sm'>State FA(b) (20m)</h4>
              {selectedBoard === 'STATE_FA_B' && <CheckCircle2 className='h-4 w-4 text-emerald-600' />}
            </div>
            <p className='mt-1 text-[11px] text-gray-500'>Slip Tests & Written Work (Tools 3 & 4)</p>
          </Card>

          <Card
            onClick={() => handleSelectPreset('CBSE')}
            className={`p-3.5 cursor-pointer border-2 transition-all hover:border-emerald-500 ${
              selectedBoard === 'CBSE' ? 'border-emerald-600 bg-emerald-50/40 shadow-sm' : 'border-gray-200'
            }`}
          >
            <div className='flex items-center justify-between'>
              <h4 className='font-semibold text-gray-900 text-xs sm:text-sm'>CBSE (8-Tier)</h4>
              {selectedBoard === 'CBSE' && <CheckCircle2 className='h-4 w-4 text-emerald-600' />}
            </div>
            <p className='mt-1 text-[11px] text-gray-500'>A1 (91-100) down to E (Needs Improvement)</p>
          </Card>

          <Card
            onClick={() => handleSelectPreset('ICSE')}
            className={`p-3.5 cursor-pointer border-2 transition-all hover:border-emerald-500 ${
              selectedBoard === 'ICSE' ? 'border-emerald-600 bg-emerald-50/40 shadow-sm' : 'border-gray-200'
            }`}
          >
            <div className='flex items-center justify-between'>
              <h4 className='font-semibold text-gray-900 text-xs sm:text-sm'>ICSE (8-Point)</h4>
              {selectedBoard === 'ICSE' && <CheckCircle2 className='h-4 w-4 text-emerald-600' />}
            </div>
            <p className='mt-1 text-[11px] text-gray-500'>Points 1 (90-100) down to 8 (Fail)</p>
          </Card>
        </div>
      </div>

      {/* 2.5 State Board 60:40 CCE Weightage Formula Card */}
      <Card className='p-4 border-l-4 border-l-emerald-600 bg-emerald-50/30'>
        <div className='flex items-start gap-3'>
          <FileSpreadsheet className='h-5 w-5 text-emerald-700 mt-0.5 shrink-0' />
          <div className='space-y-1.5 text-xs text-gray-700'>
            <h4 className='font-semibold text-sm text-gray-900'>
              State Board CCE 60:40 Weightage Formula Explained
            </h4>
            <div className='grid grid-cols-1 md:grid-cols-4 gap-3 pt-1'>
              <div className='rounded bg-white p-2.5 border shadow-2xs'>
                <p className='font-semibold text-emerald-800 text-[11px] uppercase tracking-wide'>1. Written Test (100m)</p>
                <p className='text-xs mt-1 text-gray-600'>
                  Written test is conducted out of <strong>100 Marks</strong>, then calculated down to <strong>60 Marks</strong>:
                </p>
                <p className='font-mono font-bold text-emerald-700 text-xs mt-1'>
                  Scaled = (Score ÷ 100) × 60
                </p>
              </div>

              <div className='rounded bg-white p-2.5 border shadow-2xs'>
                <p className='font-semibold text-emerald-800 text-[11px] uppercase tracking-wide'>2. FA(a) Activities (20m)</p>
                <p className='text-xs mt-1 text-gray-600'>
                  Internal Tool 1 & 2: Classroom project work, lab experiments, chart preparation & oral presentation.
                </p>
                <p className='font-mono font-bold text-emerald-700 text-xs mt-1'>Max: 20 Marks</p>
              </div>

              <div className='rounded bg-white p-2.5 border shadow-2xs'>
                <p className='font-semibold text-emerald-800 text-[11px] uppercase tracking-wide'>3. FA(b) Slip Tests (20m)</p>
                <p className='text-xs mt-1 text-gray-600'>
                  Internal Tool 3 & 4: Slip tests, student notebooks, homework exercises & written assignments.
                </p>
                <p className='font-mono font-bold text-emerald-700 text-xs mt-1'>Max: 20 Marks</p>
              </div>

              <div className='rounded bg-emerald-100/60 p-2.5 border border-emerald-300 shadow-2xs'>
                <p className='font-semibold text-emerald-900 text-[11px] uppercase tracking-wide'>4. Final Total (100m)</p>
                <p className='text-xs mt-1 text-gray-700'>
                  All 3 components are summed to produce final mark & grade:
                </p>
                <p className='font-mono font-bold text-emerald-900 text-xs mt-1'>
                  Total = Scaled (60) + FAa (20) + FAb (20)
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* 3. Scale Configuration Details & Live Calculator */}
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
        <div className='lg:col-span-2 space-y-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div className='flex flex-wrap items-center gap-2'>
              <Input
                value={scaleName}
                onChange={(e) => setScaleName(e.target.value)}
                className='font-semibold w-[320px]'
                placeholder='Scale Name'
              />
              <Badge tone='neutral'>{selectedBoard}</Badge>
              {activeScale && (
                <Badge tone={isDirty ? 'warning' : initialSource.isDefault ? 'success' : 'warning'}>
                  {isDirty
                    ? 'Unsaved changes'
                    : initialSource.isCustom
                      ? initialSource.isDefault
                        ? 'Active School Default'
                        : 'Saved Custom Scale'
                      : `Built-in ${activeScale.board} Scale`}
                </Badge>
              )}
            </div>

            {canManage && (
              <div className='flex items-center gap-2'>
                <Button
                  size='sm'
                  onClick={() => void handleSaveScale(false)}
                  disabled={saveMutation.isPending}
                  className='bg-emerald-600 text-xs text-white hover:bg-emerald-700'
                >
                  <Check className='mr-1.5 h-3.5 w-3.5' />
                  {saveMutation.isPending ? 'Saving…' : 'Save Grades'}
                </Button>
              </div>
            )}
          </div>

          <Card className='overflow-x-auto'>
            <table className='w-full text-left text-xs'>
              <thead className='bg-gray-50 text-gray-600 uppercase tracking-wider font-semibold border-b'>
                <tr>
                  <th className='p-3'>Grade</th>
                  <th className='p-3'>Min %</th>
                  <th className='p-3'>Max %</th>
                  <th className='p-3'>Grade Point</th>
                  <th className='min-w-[13rem] p-3'>Remarks / Descriptor</th>
                  {canManage && <th className='p-3 text-right'>Action</th>}
                </tr>
              </thead>
              <tbody className='divide-y'>
                {tiers.map((tier, idx) => (
                  <tr key={idx} className='hover:bg-gray-50'>
                    <td className='p-2'>
                      <Input
                        value={tier.grade}
                        onChange={(e) => handleUpdateTier(idx, 'grade', e.target.value)}
                        className='h-8 w-16 text-xs font-bold text-emerald-700'
                      />
                    </td>
                    <td className='p-2'>
                      <Input
                        type='number'
                        value={tier.min_percentage}
                        onChange={(e) =>
                          handleUpdateTier(
                            idx,
                            'min_percentage',
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        className='h-8 w-18 text-xs'
                      />
                    </td>
                    <td className='p-2'>
                      <Input
                        type='number'
                        value={tier.max_percentage}
                        onChange={(e) =>
                          handleUpdateTier(
                            idx,
                            'max_percentage',
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        className='h-8 w-18 text-xs'
                      />
                    </td>
                    <td className='p-2'>
                      <Input
                        type='number'
                        step='0.1'
                        value={tier.grade_point ?? ''}
                        onChange={(e) =>
                          handleUpdateTier(
                            idx,
                            'grade_point',
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        className='h-8 w-16 text-xs'
                      />
                    </td>
                    <td className='p-2'>
                      <Input
                        value={tier.description ?? ''}
                        onChange={(e) => handleUpdateTier(idx, 'description', e.target.value)}
                        className='h-8 text-xs'
                        placeholder='e.g. Outstanding'
                      />
                    </td>
                    {canManage && (
                      <td className='p-2 text-right'>
                        <Button
                          variant='ghost'
                          size='icon-sm'
                          className='text-[#D92D20] hover:bg-destructive/10 hover:text-[#B42318]'
                          onClick={() => handleRemoveTier(idx)}
                          disabled={tiers.length <= 1}
                        >
                          <TrashIcon className='size-4' />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className='border-t bg-muted/20 px-4 py-2 text-[11px] text-muted-foreground'>
              Student results and report cards apply the highest tier whose Min % is ≤ student percentage
              (e.g. 90.4% maps to ≥ 81% when the next tier starts at 91%). Saving sorts tiers highest-to-lowest automatically.
            </p>
            {canManage && (
              <div className='flex items-center justify-end gap-2 border-t bg-gray-50/60 px-4 py-3'>
                <Button variant='outline' size='sm' onClick={handleAddTier} className='gap-1.5 text-xs'>
                  <Plus className='h-3.5 w-3.5' /> Add Grade Tier
                </Button>
                <Button
                  size='sm'
                  onClick={() => void handleSaveScale(true)}
                  disabled={saveMutation.isPending}
                  className='bg-emerald-600 text-xs text-white hover:bg-emerald-700'
                >
                  <Check className='mr-1.5 h-3.5 w-3.5' />
                  {saveMutation.isPending ? 'Saving…' : 'Save as School Default'}
                </Button>
              </div>
            )}
          </Card>
        </div>

        {/* 4. Live Evaluator & Saved Scales List */}
        <div className='space-y-4'>
          {/* Interactive State Board 60:40 CCE Calculator */}
          <Card className='p-4 space-y-3 bg-gradient-to-br from-emerald-50/60 to-white border-emerald-200'>
            <div className='flex items-center gap-2 text-emerald-900 font-semibold text-sm'>
              <Calculator className='h-4 w-4 text-emerald-700' /> State Board 60:40 Live Tester
            </div>
            <p className='text-xs text-gray-500'>
              Enter test and activity marks to preview live 60:40 scaling and resulting grade:
            </p>

            <div className='space-y-2.5 pt-1'>
              <div className='flex items-center justify-between text-xs'>
                <label className='font-medium text-gray-700'>Written Exam (out of 100):</label>
                <div className='flex items-center gap-1.5'>
                  <Input
                    type='number'
                    min={0}
                    max={100}
                    value={writtenMarks}
                    onChange={(e) => setWrittenMarks(Math.max(0, Math.min(100, Number(e.target.value))))}
                    className='h-8 w-20 text-xs text-right'
                  />
                  <span className='text-[10px] text-gray-500'>/ 100</span>
                </div>
              </div>

              <div className='flex items-center justify-between text-xs bg-emerald-50/50 p-1.5 rounded border border-emerald-100'>
                <span className='text-emerald-800 font-medium'>Scaled to 60 (Written × 0.6):</span>
                <span className='font-mono font-bold text-emerald-700'>{scaledWritten} / 60</span>
              </div>

              <div className='flex items-center justify-between text-xs'>
                <label className='font-medium text-gray-700'>FA(a) Activity (out of 20):</label>
                <div className='flex items-center gap-1.5'>
                  <Input
                    type='number'
                    min={0}
                    max={20}
                    value={faaMarks}
                    onChange={(e) => setFaaMarks(Math.max(0, Math.min(20, Number(e.target.value))))}
                    className='h-8 w-20 text-xs text-right'
                  />
                  <span className='text-[10px] text-gray-500'>/ 20</span>
                </div>
              </div>

              <div className='flex items-center justify-between text-xs'>
                <label className='font-medium text-gray-700'>FA(b) Slip Test (out of 20):</label>
                <div className='flex items-center gap-1.5'>
                  <Input
                    type='number'
                    min={0}
                    max={20}
                    value={fabMarks}
                    onChange={(e) => setFabMarks(Math.max(0, Math.min(20, Number(e.target.value))))}
                    className='h-8 w-20 text-xs text-right'
                  />
                  <span className='text-[10px] text-gray-500'>/ 20</span>
                </div>
              </div>

              <div className='mt-2 rounded-lg border border-emerald-300 bg-white p-3 text-center shadow-xs'>
                <p className='text-xs text-gray-500'>Combined Total Marks (out of 100)</p>
                <p className='text-2xl font-bold text-emerald-800 font-mono'>
                  {finalCceTotal} <span className='text-xs font-normal text-gray-500'>/ 100</span>
                </p>
                <div className='mt-1 inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 border border-emerald-200'>
                  <span className='text-xs font-bold text-emerald-800'>Grade {evaluatedCceGrade?.grade ?? '—'}</span>
                  {evaluatedCceGrade?.grade_point !== undefined && (
                    <span className='text-[10px] text-emerald-600 font-medium'>
                      ({evaluatedCceGrade.grade_point} GP)
                    </span>
                  )}
                </div>
                <p className='text-[11px] text-gray-500 mt-1'>
                  {evaluatedCceGrade?.description ?? 'No tier matched'}
                </p>
              </div>
            </div>
          </Card>

          {/* Simple Cutoff Percentage Tester */}
          <Card className='p-4 space-y-3 bg-gray-50/50'>
            <div className='flex items-center gap-2 text-gray-800 font-semibold text-xs'>
              <Sparkles className='h-3.5 w-3.5 text-gray-500' /> Standard Percentage Cutoff Tester
            </div>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-1.5'>
                <Input
                  type='number'
                  step='0.1'
                  min={0}
                  max={100}
                  value={testPercent}
                  onChange={(e) => setTestPercent(Number(e.target.value))}
                  className='h-8 w-20 text-xs'
                />
                <span className='text-xs font-semibold text-gray-600'>%</span>
              </div>
              <div className='text-right'>
                <span className='font-bold text-sm text-emerald-700'>{evaluatedGrade?.grade ?? '—'}</span>
                <span className='text-[11px] text-gray-500 ml-1.5'>({evaluatedGrade?.description ?? ''})</span>
              </div>
            </div>
          </Card>

          {/* Configured Scales */}
          <Card className='p-4 space-y-3'>
            <h4 className='font-semibold text-sm text-gray-900'>Saved School Grading Scales</h4>
            {scales.length === 0 ? (
              <p className='text-xs text-gray-500'>
                {activeScale
                  ? `No custom scales saved yet. Currently applying the built-in ${activeScale.name} (${activeScale.board}).`
                  : 'No custom scales saved yet. Currently applying the school board scale.'}
              </p>
            ) : (
              <div className='space-y-2'>
                {scales.map((s) => (
                  <div
                    key={s.id}
                    className='flex items-center justify-between gap-2 p-2.5 rounded border hover:bg-gray-50 text-xs'
                  >
                    <div className='min-w-0'>
                      <p className='truncate font-medium text-gray-900'>{s.name}</p>
                      <p className='text-[10px] text-gray-500'>{s.board} • {s.tiers.length} tiers</p>
                    </div>
                    <div className='flex shrink-0 items-center gap-1.5'>
                      <Button
                        variant='ghost'
                        size='sm'
                        className='h-6 px-2 text-[10px]'
                        onClick={() => onInspectScale(s.id)}
                      >
                        <Eye className='mr-1 h-3 w-3' /> Load
                      </Button>
                      <div className='flex w-20 justify-end'>
                        {s.is_default ? (
                          <Badge tone='success'>Default</Badge>
                        ) : (
                          canManage && (
                            <Button
                              variant='ghost'
                              size='sm'
                              className='h-6 px-2 text-[10px]'
                              onClick={async () => {
                                await setDefaultMutation.mutateAsync(s.id)
                                onResetToActive()
                                alerts.success(`Set ${s.name} as default`)
                              }}
                            >
                              Set Default
                            </Button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
