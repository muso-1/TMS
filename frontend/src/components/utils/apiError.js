export function getApiErrorMessage(error) {

  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    'Something went wrong. Please try again.'
  )
}


export function getApiErrorStatus(error) {

  return error?.response?.status ?? null
}


export function isUnauthorized(error) {

  return getApiErrorStatus(error) === 401
}


export function isForbidden(error) {

  return getApiErrorStatus(error) === 403
}
