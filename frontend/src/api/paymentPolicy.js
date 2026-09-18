import api from './api'

export async function getPaymentPolicy() {

  const response =
    await api.get(
      '/payment-policy'
    )

  return response.data
}

export async function updatePaymentPolicy(
  data
) {

  const response =
    await api.put(
      '/payment-policy',
      data
    )

  return response.data
}