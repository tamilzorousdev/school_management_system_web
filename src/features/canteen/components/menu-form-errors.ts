import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { toApiError } from '@/lib/api/errors'

export function applyApiError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: Path<T>[],
  codeFields: Record<string, Path<T>> = {}
) {
  const apiError = toApiError(error)
  let mapped = false
  apiError.fieldErrors.forEach((item) => {
    const field = fields.find((name) => name === item.field)
    if (field) {
      setError(field, { message: item.message }, { shouldFocus: !mapped })
      mapped = true
    }
  })
  const codeField = codeFields[apiError.code]
  if (codeField) {
    setError(codeField, { message: apiError.message }, { shouldFocus: true })
    mapped = true
  }
  if (!mapped) setError('root' as Path<T>, { message: apiError.message })
}
