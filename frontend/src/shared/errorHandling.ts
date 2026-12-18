import { BackendError } from './types'

export const isNonNullObject = (value: unknown): value is object => {
  return typeof value === 'object' && value !== null
}
export const isBackendError = (value: unknown): value is BackendError => {
  return (
    isNonNullObject(value) &&
    'data' in value &&
    isNonNullObject(value.data) &&
    'error' in value.data &&
    typeof value.data.error === 'string'
  )
}
