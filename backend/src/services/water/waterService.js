const prisma = require('../../lib/prisma')

const { auditService } = require('../auditService')
const AUDIT_ACTIONS = require('../../utils/auditActions')
const AUDIT_ENTITIES = require('../../utils/auditEntities')

async function getWaterServiceStatus({
  tx = prisma,
  unitId
}) {

  const unit =
    await tx.unit.findUnique({
      where: {
        id: unitId
      },

      select: {
        waterServiceStatus: true
      }
    })

  if (!unit) {
    throw new Error(
      'Unit not found'
    )
  }

  return unit.waterServiceStatus
}

async function disconnectWaterService({
  unitId,
  reason,
  auditContext
}) {

  return prisma.$transaction(
    async (tx) => {

      const unit =
        await tx.unit.findUnique({
          where: {
            id: unitId
          }
        })

      if (!unit) {
        throw new Error(
          'Unit not found'
        )
      }

      if (
        unit.waterServiceStatus ===
        'disconnected'
      ) {
        throw new Error(
          'Water service is already disconnected'
        )
      }

      const updatedUnit =
        await tx.unit.update({
          where: {
            id: unitId
          },

          data: {
            waterServiceStatus:
              'disconnected'
          }
        })

      await auditService.logAction({
        tx,

        userId:
          auditContext.userId,

        userEmail:
          auditContext.userEmail,

        ipAddress:
          auditContext.ipAddress,

        action:
          AUDIT_ACTIONS.DISCONNECT_WATER_SERVICE,

        entityType:
          AUDIT_ENTITIES.UNIT,

        entityId:
          unitId,

        details: {
          previousStatus:
            unit.waterServiceStatus,

          newStatus:
            'disconnected',

          reason:
            reason || null
        }
      })

      return updatedUnit
    }
  )
}

async function reconnectWaterService({
  unitId,
  reason,
  auditContext
}) {

  return prisma.$transaction(
    async (tx) => {

      const unit =
        await tx.unit.findUnique({
          where: {
            id: unitId
          }
        })

      if (!unit) {
        throw new Error(
          'Unit not found'
        )
      }

      if (
        unit.waterServiceStatus ===
        'active'
      ) {
        throw new Error(
          'Water service is already active'
        )
      }

      const updatedUnit =
        await tx.unit.update({
          where: {
            id: unitId
          },

          data: {
            waterServiceStatus:
              'active'
          }
        })

      await auditService.logAction({
        tx,

        userId:
          auditContext.userId,

        userEmail:
          auditContext.userEmail,

        ipAddress:
          auditContext.ipAddress,

        action:
          AUDIT_ACTIONS.RECONNECT_WATER_SERVICE,

        entityType:
          AUDIT_ENTITIES.UNIT,

        entityId:
          unitId,

        details: {
          previousStatus:
            unit.waterServiceStatus,

          newStatus:
            'active',

          reason:
            reason || null
        }
      })

      return updatedUnit
    }
  )
}

module.exports = {
  getWaterServiceStatus,
  disconnectWaterService,
  reconnectWaterService
}