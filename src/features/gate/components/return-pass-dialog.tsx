import { NoteDialog } from '@/features/maintenance/components/shared'
import { alerts } from '@/lib/alerts'
import { toApiError } from '@/lib/api/errors'
import { gateApi, useGateMutation, type GatePass } from '../api'

export function ReturnPassDialog({
  pass,
  onOpenChange,
}: {
  pass: GatePass | null
  onOpenChange: (open: boolean) => void
}) {
  const markReturned = useGateMutation(({ id, note }: { id: number; note: string }) =>
    gateApi.returnPass(id, note)
  )
  return (
    <NoteDialog
      open={Boolean(pass)}
      onOpenChange={onOpenChange}
      title='Mark this student as returned?'
      description={pass ? `${pass.student.name} is back from pass ${pass.pass_no}.` : ''}
      label='Note (optional)'
      placeholder='Came back with the father'
      confirmText='Mark returned'
      onConfirm={async (note) => {
        if (!pass) return
        try {
          await markReturned.mutateAsync({ id: pass.id, note })
          alerts.success('Marked as returned')
          onOpenChange(false)
        } catch (error) {
          const apiError = toApiError(error)
          if (apiError.fieldErrors.length) throw error
          alerts.error(
            apiError.code === 'GATE_PASS_NOT_RELEASED'
              ? 'Only a released pass can be marked as returned'
              : apiError.message
          )
          onOpenChange(false)
        }
      }}
    />
  )
}
