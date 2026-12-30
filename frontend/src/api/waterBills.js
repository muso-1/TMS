import { api } from './client'

export const listWaterBills = () =>
  api.get('/api/waterbills').then(r => r.data)

export const createWaterBills = async (data) => {
  const res = await api.post('/api/waterbills', data)
  return res.data
}

export async function LatestUnitReading(unitId) {
  const res = await api.get(
    `/api/waterbills/unit/${unitId}/latest-reading`
  )

  return res.data
}

export const voidWaterBill = (billId, reason) =>
  api.patch(
    `/api/waterbills/${billId}/void`,
    { reason }
  ).then(r => r.data)

export const getWaterRate = async () => {
  const res = await api.get(
    '/api/waterbills/config/water-rate'
  )

  return res.data
}