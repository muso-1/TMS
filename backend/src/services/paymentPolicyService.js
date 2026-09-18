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
    // FIND EXISTING POLICY
    // ============================================

    let policy =
      await tx.paymentPolicy.findFirst()

    const previousPolicy =
      await tx.paymentPolicy.findFirst({
        include: {
          priorities: {
            orderBy: {
              priority: 'asc'
            }
          }
        }
      })

    // ============================================
    // CREATE POLICY IF IT DOESN'T EXIST
    // ============================================

    if (!policy) {

      policy =
        await tx.paymentPolicy.create({
          data: {
            allocationMode
          }
        })

    } else {

      // ==========================================
      // UPDATE ALLOCATION MODE
      // ==========================================

      policy =
        await tx.paymentPolicy.update({
          where: {
            id: policy.id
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
        policyId: policy.id
      }
    })

    if (allocationMode === 'automatic') {

      if (
        !Array.isArray(priorities) ||
        priorities.length === 0
      ) {
        throw new Error(
          'At least one allocation priority is required'
        )
      }

      await tx.paymentPolicyPriority.createMany({
        data: priorities.map(
          (item, index) => ({
            policyId:
              policy.id,
            billType:
              item.billType,
            waterState:
              item.waterState || null,
            priority:
              index + 1
          })
        )
      })
    }

    // ============================================
    // AUDIT COMPLETED POLICY CHANGE
    // ============================================

    await logAction({
      tx,
      userId:
        auditContext.userId,
      userEmail:
        auditContext.userEmail,
      ipAddress:
        auditContext.ipAddress,
      action:
        AUDIT_ACTIONS.UPDATE_PAYMENT_POLICY,
      entityType:
        AUDIT_ENTITIES.PAYMENT_POLICY,
      entityId:
        policy.id,
      details: {
        previous: {
          allocationMode:
            previousPolicy?.allocationMode,
          priorities:
            previousPolicy?.priorities
        },
        new: {
          allocationMode,
          priorities
        }
      }
    })

    // ============================================
    // FETCH FINAL POLICY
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