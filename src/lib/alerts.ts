import { toast } from 'sonner'

interface AlertOptions {
  description?: string
  duration?: number
  id?: string | number
}

const toastId = (kind: string, message: string, options?: AlertOptions) =>
  options?.id ?? `${kind}:${message}:${options?.description ?? ''}`

export const alerts = {
  success: (message: string, options?: AlertOptions) =>
    toast.success(message, { id: toastId('success', message, options), ...options }),
  error: (message: string, options?: AlertOptions) =>
    toast.error(message, { id: toastId('error', message, options), ...options }),
  warning: (message: string, options?: AlertOptions) =>
    toast.warning(message, { id: toastId('warning', message, options), ...options }),
  info: (message: string, options?: AlertOptions) =>
    toast.info(message, { id: toastId('info', message, options), ...options }),
}
