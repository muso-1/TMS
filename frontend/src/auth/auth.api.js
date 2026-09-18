import axios from 'axios'

import {
  getAccessToken,
} from './auth.storage'


const authApi =
  axios.create({

    baseURL:
      import.meta.env.VITE_API_BASE_URL,

    withCredentials: true,

    headers: {
      'Content-Type':
        'application/json',
    },

  })


/*
 * Attach the access token to
 * authenticated auth requests
 * such as /auth/me.
 *
 * This does NOT perform automatic
 * token refresh.
 */
authApi.interceptors.request.use(
  (config) => {

    const token =
      getAccessToken()

    if (token) {

      config.headers.Authorization =
        `Bearer ${token}`

    }

    return config
  }
)


export async function loginUser(
  credentials
) {

  const response =
    await authApi.post(
      '/auth/login',
      credentials
    )

  return response.data
}


export async function refreshAccessToken() {

  const response =
    await authApi.post(
      '/auth/refresh'
    )

  return response.data
}


export async function logoutUser() {

  await authApi.post(
    '/auth/logout'
  )

}


export async function getCurrentUser() {

  const response =
    await authApi.get(
      '/auth/me'
    )

  return response.data.user

}
