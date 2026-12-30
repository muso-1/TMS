import { api } from './client'


export async function getDashboardSummary({
  billingPeriod,
  tenantId,
}) {
  const response = await api.get('/api/dashboard/summary', {
    params: {
      billingPeriod,
      tenantId: tenantId || undefined,
    },
  })

  return response.data
}
