import { api } from './client'

export const getSystemConfigs = async () => {

  const response = await api.get(
    '/admin/config'
  )

  return response.data
}


export const getSystemConfig = async (key) => {

  const response = await api.get(
    `/admin/config/${key}`
  )

  return response.data
}


export const updateSystemConfig = async ({
  key,
  value
}) => {

  const response = await api.patch(
    `/admin/config/${key}`,
    {
      value
    }
  )

  return response.data
}