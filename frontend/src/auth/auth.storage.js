const ACCESS_TOKEN_KEY = 'tms_access_token'

export function setAccessToken(
  accessToken
) {
  localStorage.setItem(
    ACCESS_TOKEN_KEY,
    accessToken
  )
}

export function getAccessToken() {
  return localStorage.getItem(
    ACCESS_TOKEN_KEY
  )
}

export function clearAccessToken() {
  localStorage.removeItem(
    ACCESS_TOKEN_KEY
  )
}