import { BackendError, BackendMiscError, BackendValidationError, ValidationErrorItem } from './types'

export const formatValidationErrors = (error: BackendValidationError): string => {
  return error.data.error.map(item => `${item.name}: ${item.error}`).join(', ')
}

export const isNonNullObject = (value: unknown): value is object => {
  return typeof value === 'object' && value !== null
}

export const isNonEmptyArray = (value: unknown): value is object => {
  return Array.isArray(value) && value.length > 0
}

const isValidationErrorItem = (value: unknown): value is ValidationErrorItem => {
  return (
    isNonNullObject(value) &&
    'name' in value &&
    typeof value.name === 'string' &&
    'error' in value &&
    typeof value.error === 'string'
  )
}

const isBackendError = (value: unknown): value is BackendError => {
  return (
    isNonNullObject(value) &&
    'status' in value &&
    typeof value.status === 'string' &&
    'data' in value &&
    isNonNullObject(value.data) &&
    'error' in value.data
  )
}

export const isBackendMiscError = (value: unknown): value is BackendMiscError => {
  return isBackendError(value) && typeof value.data.error === 'string'
}

export const isBackendValidationError = (value: unknown): value is BackendValidationError => {
  return (
    isBackendError(value) &&
    isNonEmptyArray(value.data.error) &&
    value.data.error.every(item => isValidationErrorItem(item))
  )
}
