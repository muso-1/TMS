const prisma = require('../../lib/prisma')

const {
  allocatePaymentAutomatically
} = require('./paymentAllocationEngine')

const {
  getPolicy
} = require('./paymentAllocationPolicy')

const {
  syncPaymentFinancials
} = require('../syncPaymentFinancials')

const { logAction } = require('../auditService')
const AUDIT_ACTIONS = require('../../utils/auditActions')
const AUDIT_ENTITIES = require('../../utils/auditEntities')

async function applyPayment({
  tenantId,
  amount,
  paidAt,
  method,
  reference,
  note,
  
  auditContext
}) {

  // ==================================================
  // VALIDATION
  // ==================================================

  const paymentAmount = Number(amount)

  if (!tenantId) {
    throw new Error('tenantId is required')
  }

  if (
    !Number.isFinite(paymentAmount) ||
    paymentAmount <= 0
  ) {
    throw new Error(
      'Payment amount must be greater than zero'
    )
  }

  return prisma.$transaction(async (tx) => {

    // ==================================================
    // VERIFY TENANT
    // ==================================================

    const tenant =
      await tx.tenant.findUnique({
        where: {
          id: tenantId
        },

        select: {
          id: true
        }
      })

    if (!tenant) {
      throw new Error(
        'Tenant not found'
      )
    }

    // ==================================================
    // LOAD GLOBAL PAYMENT POLICY
    // SINGLE-PROPERTY SYSTEM
    // ==================================================

    const policy =
      await getPolicy(tx)

    if (!policy) {
      throw new Error(
        'Payment allocation policy is not configured'
      )
    }

    // ==================================================
    // CREATE PAYMENT
    // ==================================================

    const payment =
      await tx.payment.create({
        data: {

          tenantId,

          amountReceived:
            paymentAmount,

          // Snapshot initialized here.
          // syncPaymentFinancials() becomes
          // authoritative after allocations.
          totalAllocated: 0,

          unappliedAmount:
            paymentAmount,

          paidAt:
            paidAt
              ? new Date(paidAt)
              : new Date(),

          method,
          reference,
          note
        }
      })

    await logAction({
      tx,
      userId:
        auditContext.userId,
      userEmail:
        auditContext.userEmail,
      action:
        AUDIT_ACTIONS.RECORD_PAYMENT,
      entityType:
        AUDIT_ENTITIES.PAYMENT,
      entityId:
        payment.id,
      ipAddress:
        auditContext.ipAddress,
      details: {
        tenantId,
        amountReceived:
          payment.amountReceived,
        paidAt: 
          payment.paidAt,
        method:
          payment.method,
        reference:
          payment.reference
      }
    })

    let allocations = []

    // ==================================================
    // AUTOMATIC ALLOCATION
    // ==================================================

    if (
      policy.allocationMode ===
      'automatic'
    ) {

      allocations =
        await allocatePaymentAutomatically({
          tx,
          paymentId: payment.id,
          tenantId,
          paymentAmount,
          policy,

          auditContext
        })
    }

    // ==================================================
    // MANUAL MODE
    // ==================================================

    /*
      In manual mode, no PaymentAllocation records
      are created here.

      Payment remains unapplied until an authorized
      user explicitly allocates it.

      Example:

      amountReceived = 30,000
      totalAllocated = 0
      unappliedAmount = 30,000
    */

    // ==================================================
    // SYNCHRONIZE PAYMENT SNAPSHOT
    // ==================================================

    await syncPaymentFinancials(
      tx,
      payment.id
    )

    // ==================================================
    // FETCH FINAL PAYMENT STATE
    // ==================================================

    const syncedPayment =
      await tx.payment.findUnique({
        where: {
          id: payment.id
        }
      })

    return {

      paymentId:
        payment.id,

      amountReceived:
        syncedPayment.amountReceived,

      totalAllocated:
        syncedPayment.totalAllocated,

      unappliedAmount:
        syncedPayment.unappliedAmount,

      allocationMode:
        policy.allocationMode,

      allocations
    }
  })
}

module.exports = {
  applyPayment
}