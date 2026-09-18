const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

const configService = require('../services/configService')

async function getWaterRate(tx = prisma) {

  const value = await configService.get(
    'WATER_DEFAULT_RATE',
    tx
  )

  const rate = Number(value)

  if (!Number.isFinite(rate) || rate < 0) {
    throw new Error(
      'WATER_DEFAULT_RATE must be a valid non-negative number'
    )
  }

  return rate
}
async function getActiveLeaseForUnit(unitId, tx = prisma) {
  return await tx.lease.findFirst({
    where: {
      unitId,
      status: 'active',
    },
    include: {
      tenant: true,
      unit: true,
    },
  })
}

module.exports = {
  getWaterRate,
  getActiveLeaseForUnit,
}