import { api } from './client'

export const getUsers = async (params) => {
  const response = await api.get('/api/users', {
    params
  })

  return response.data
}

export const createUser = async (data) => {
  const response = await api.post('/api/users', data)

  return response.data
}

export const updateUser = async ({ id, data }) => {
  console.log('updateUser user_id:', id)
  console.log('updateUser data:', data)
  
  const response = await api.patch(
    `/api/users/${id}`,
    data
  )

  return response.data
}

export const deactivateUser = async (id) => {
  const response = await api.delete(
    `/api/users/${id}`
  )

  return response.data
}

export const resetUserPassword = async ({ id, newPassword }) => {
  const response = await api.post(
    `/api/users/${id}/reset-password`,
    {
      newPassword
    }
  )

  return response.data
}

export const changeOwnPassword = async (data) => {
  const response = await api.patch(
    '/api/users/me/password',
    data
  )

  return response.data
}

// Request a password reset link
export async function forgotPassword(email) {
  const response = await api.post(
    '/users/forgot-password',
    { email }
  )

  return response.data
}


// Complete password reset using the emailed token
export async function resetPassword({
  token,
  newPassword,
}) {
  const response = await api.post(
    '/users/reset-password',
    {
      token,
      newPassword,
    }
  )

  return response.data
}