import { NotificationContext } from '@/components/Notification'
import { useContext } from 'react'
import { isBackendValidationError } from '@/shared/errorHandling'

type ErrorWithMessage = {
  message?: string
  data?: unknown
}

export const getErrorMessage = (error: unknown, fallback: string): string => {
  if (isBackendValidationError(error)) {
    return error.data.error.map(validationError => validationError.error).join(', ')
  }

  const unknownError = error as ErrorWithMessage

  if (typeof unknownError?.data === 'string' && unknownError.data.trim() !== '') return unknownError.data
  if (typeof unknownError?.message === 'string' && unknownError.message.trim() !== '') return unknownError.message

  return fallback
}

export const useNotify = () => {
  const { notify, setMessage } = useContext(NotificationContext)
  // setMessage can be used to change a notification's message without creating a new one
  // use this to create a progress bar etc.
  return { notify, setMessage }
}
