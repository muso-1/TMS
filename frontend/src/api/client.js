import axios from 'axios'

import {
  getAccessToken,
  setAccessToken,
  clearAccessToken,
} from '../auth/auth.storage'

import {
  refreshAccessToken,
} from '../auth/auth.api'


export const api =
  axios.create({

    baseURL:
      import.meta.env.VITE_API_BASE_URL,

    headers: {
      'Content-Type':
        'application/json',
    },

    withCredentials: true,

  })


let refreshPromise = null


/*
 * Attach the current access token
 * to every normal API request.
 */
api.interceptors.request.use(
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


/*
 * Handle expired access tokens.
 *
 * If several requests receive 401
 * at the same time, they share the
 * same refresh request.
 */
api.interceptors.response.use(

  (response) => {

    return response

  },

  async (error) => {

    const originalRequest =
      error.config


    /*
     * Only handle 401 responses.
     */
    if (
      error.response?.status !== 401
    ) {

      return Promise.reject(error)

    }


    /*
     * If this request has already
     * been retried, do not retry it
     * again.
     */
    if (
      originalRequest?._retry
    ) {

      clearAccessToken()

      return Promise.reject(error)

    }


    /*
     * Mark the original request so
     * it cannot enter an infinite
     * retry cycle.
     */
    originalRequest._retry = true


    try {

      /*
       * If another request is already
       * refreshing the token, wait for
       * that same refresh operation.
       */
      if (!refreshPromise) {

        refreshPromise =
          refreshAccessToken()
            .finally(() => {

              refreshPromise =
                null

            })

      }


      /*
       * refreshAccessToken() returns:
       *
       * {
       *   accessToken: '...'
       * }
       */
      const result =
        await refreshPromise


      const newAccessToken =
        result.accessToken


      if (!newAccessToken) {

        throw new Error(
          'Refresh response did not contain an access token'
        )

      }


      /*
       * Store the new access token.
       */
      setAccessToken(
        newAccessToken
      )


      /*
       * Add the new token to the
       * original failed request.
       */
      originalRequest.headers =
        originalRequest.headers || {}

      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`


      /*
       * Retry the original request.
       */
      return api(
        originalRequest
      )

    } catch (refreshError) {

      /*
       * Refresh failed.
       *
       * The access token is no
       * longer usable.
       */
      clearAccessToken()

      return Promise.reject(
        refreshError
      )

    }

  }

)
