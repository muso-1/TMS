const prisma = require('../lib/prisma')

const { logAction } = require('./auditService')
const AUDIT_ACTIONS = require('../utils/auditActions')
const AUDIT_ENTITIES = require('../utils/auditEntities')

async function getPaymentPolicy() {

  let policy =
    await prisma.paymentPolicy.findFirst({
      include: {
        priorities: {
          orderBy: {
            priority: 'asc'
          }
        }
      }
    })

  if (!policy) {

    policy =
      await prisma.paymentPolicy.create({
        data: {
          allocationMode: 'automatic'
        },
        include: {
          priorities: true
        }
      })
  }

  return policy
}

async function updatePaymentPolicy({
  allocationMode,
  priorities,
  auditContext
}) {
  return prisma.$transaction(async (tx) => {

    // ============================================
    // VALIDATE ALLOCATION MODE
    // ============================================

    if (!['automatic', 'manual'].includes(allocationMode)) {
      throw new Error(
        'Invalid payment allocation mode'
      )
    }

    // ============================================
    // FIND EXISTING DEFAULT POLICY
    // ============================================

    const previousPolicy =
      await tx.paymentPolicy.findUnique({
        where: {
          key: 'default'
        },
        include: {
          priorities: {
            orderBy: {
              priority: 'asc'
            }
          }
        }
      })

    // ============================================
    // VALIDATE PRIORITIES
    // ============================================

    if (allocationMode === 'automatic') {

      if (
        !Array.isArray(priorities) ||
        priorities.length === 0
      ) {
        throw new Error(
          'At least one allocation priority is required'
        )
      }

      const seen = new Set()

      for (const item of priorities) {

        if (
          !['rent', 'water'].includes(item.billType)
        ) {
          throw new Error(
            `Invalid bill type: ${item.billType}`
          )
        }

        // Rent must not have a water state
        if (
          item.billType === 'rent' &&
          item.waterState != null
        ) {
          throw new Error(
            'Rent priority cannot have a water state'
          )
        }

        // Water must have a valid water state
        if (
          item.billType === 'water' &&
          !['active', 'disconnected'].includes(
            item.waterState
          )
        ) {
          throw new Error(
            'Water priority must specify active or disconnected water state'
          )
        }

        const key =
          `${item.billType}:${item.waterState || 'none'}`

        if (seen.has(key)) {
          throw new Error(
            `Duplicate allocation priority: ${key}`
          )
        }

        seen.add(key)
      }
    }

    // ============================================
    // CREATE OR UPDATE DEFAULT POLICY
    // ============================================

    let policy

    if (!previousPolicy) {

      policy =
        await tx.paymentPolicy.create({
          data: {
            key: 'default',
            allocationMode
          }
        })

    } else {

      policy =
        await tx.paymentPolicy.update({
          where: {
            id: previousPolicy.id
          },
          data: {
            allocationMode
          }
        })
    }

    // ============================================
    // REPLACE PRIORITIES
    // ============================================

    await tx.paymentPolicyPriority.deleteMany({
      where: {
        paymentPolicyId: policy.id
      }
    })

    if (allocationMode === 'automatic') {

      await tx.paymentPolicyPriority.createMany({
        data: priorities.map((item, index) => ({
          paymentPolicyId: policy.id,
          billType: item.billType,
          waterState: item.waterState || null,
          priority: index + 1
        }))
      })
    }

    // ============================================
    // AUDIT POLICY CHANGE
    // ============================================

    await logAction({
      tx,
      userId: auditContext.userId,
      userEmail: auditContext.userEmail,
      ipAddress: auditContext.ipAddress,
      action: AUDIT_ACTIONS.UPDATE_PAYMENT_POLICY,
      entityType: AUDIT_ENTITIES.PAYMENT_POLICY,
      entityId: policy.id,
      details: {
        previous: previousPolicy
          ? {
              allocationMode:
                previousPolicy.allocationMode,
              priorities:
                previousPolicy.priorities
            }
          : null,

        new: {
          allocationMode,
          priorities:
            allocationMode === 'automatic'
              ? priorities
              : []
        }
      }
    })

    // ============================================
    // RETURN FINAL POLICY
    // ============================================

    return tx.paymentPolicy.findUnique({
      where: {
        id: policy.id
      },
      include: {
        priorities: {
          orderBy: {
            priority: 'asc'
          }
        }
      }
    })
  })
}

module.exports = {
    getPaymentPolicy,
    updatePaymentPolicy
}