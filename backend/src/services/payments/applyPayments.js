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

const {
  logAction
} = require('../auditService')

const AUDIT_ACTIONS =
  require('../../utils/auditActions')

const AUDIT_ENTITIES =
  require('../../utils/auditEntities')


const VALID_PAYMENT_PROVIDERS = [
  'MANUAL',
  'MPESA_C2B',
  'MPESA_STK',
  'BANK'
]


async function applyPayment({
  tenantId,
  amount,
  paidAt,
  method,
  reference,

  provider = 'MANUAL',
  providerReference = null,

  note,

  auditContext
}) {

  // ==================================================
  // VALIDATION
  // ==================================================

  const paymentAmount =
    Number(amount)


  if (!tenantId) {
    throw new Error(
      'tenantId is required'
    )
  }


  if (
    !Number.isFinite(paymentAmount) ||
    paymentAmount <= 0
  ) {
    throw new Error(
      'Payment amount must be greater than zero'
    )
  }


  if (
    !VALID_PAYMENT_PROVIDERS.includes(
      provider
    )
  ) {
    throw new Error(
      `Unsupported payment provider: ${provider}`
    )
  }


  if (
    provider !== 'MANUAL' &&
    !providerReference
  ) {
    throw new Error(
      'providerReference is required for external payment providers'
    )
  }


  // ==================================================
  // TRANSACTION
  // ==================================================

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
    // PAYMENT IDEMPOTENCY PRE-CHECK
    //
    // This is an optimisation only.
    // The database unique constraint remains
    // the authoritative protection.
    // ==================================================

    if (providerReference) {

      const existingPayment =
        await tx.payment.findUnique({

          where: {
            provider_providerReference: {
              provider,
              providerReference
            }
          }
        })


      if (existingPayment) {

        // ----------------------------------------------
        // IMPORTANT:
        // The same provider transaction must not be
        // associated with another tenant.
        // ----------------------------------------------

        if (
          existingPayment.tenantId !==
          tenantId
        ) {
          throw new Error(
            'Provider transaction already belongs to another tenant'
          )
        }


        // ----------------------------------------------
        // Validate the duplicate request against the
        // original financial payment.
        // ----------------------------------------------

        if (
          existingPayment.amountReceived !==
          paymentAmount
        ) {
          throw new Error(
            'Provider transaction already exists with a different amount'
          )
        }


        return {

          duplicate: true,

          paymentId:
            existingPayment.id,

          amountReceived:
            existingPayment.amountReceived,

          totalAllocated:
            existingPayment.totalAllocated,

          unappliedAmount:
            existingPayment.unappliedAmount,

          allocationMode:
            'existing',

          allocations: []
        }
      }
    }


    // ==================================================
    // LOAD GLOBAL PAYMENT POLICY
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
    //
    // The unique constraint:
    //
    // @@unique([
    //   provider,
    //   providerReference
    // ])
    //
    // is the final idempotency protection.
    // ==================================================

    let payment

    try {

      payment =
        await tx.payment.create({

          data: {

            tenantId,

            amountReceived:
              paymentAmount,

            totalAllocated:
              0,

            unappliedAmount:
              paymentAmount,

            paidAt:
              paidAt
                ? new Date(paidAt)
                : new Date(),

            method,

            reference,

            provider,

            providerReference,

            note
          }
        })

    } catch (error) {

      // ==================================================
      // CONCURRENT DUPLICATE
      // ==================================================

      if (
        error.code === 'P2002' &&
        providerReference
      ) {

        const existingPayment =
          await tx.payment.findUnique({

            where: {
              provider_providerReference: {
                provider,
                providerReference
              }
            }
          })


        if (existingPayment) {

          if (
            existingPayment.tenantId !==
            tenantId
          ) {
            throw new Error(
              'Provider transaction already belongs to another tenant'
            )
          }


          if (
            existingPayment.amountReceived !==
            paymentAmount
          ) {
            throw new Error(
              'Provider transaction already exists with a different amount'
            )
          }


          return {

            duplicate: true,

            paymentId:
              existingPayment.id,

            amountReceived:
              existingPayment.amountReceived,

            totalAllocated:
              existingPayment.totalAllocated,

            unappliedAmount:
              existingPayment.unappliedAmount,

            allocationMode:
              'existing',

            allocations: []
          }
        }
      }


      throw error
    }


    // ==================================================
    // AUDIT PAYMENT CREATION
    // ==================================================

    await logAction({

      tx,

      userId:
        auditContext?.userId || null,

      userEmail:
        auditContext?.userEmail ||
        'system',

      action:
        AUDIT_ACTIONS.RECORD_PAYMENT,

      entityType:
        AUDIT_ENTITIES.PAYMENT,

      entityId:
        payment.id,

      ipAddress:
        auditContext?.ipAddress ||
        null,

      details: {

        tenantId,

        amountReceived:
          payment.amountReceived,

        paidAt:
          payment.paidAt,

        method,

        reference,

        provider,

        providerReference
      }
    })


    // ==================================================
    // AUTOMATIC ALLOCATION
    // ==================================================

    let allocations = []


    if (
      policy.allocationMode ===
      'automatic'
    ) {

      allocations =
        await allocatePaymentAutomatically({

          tx,

          paymentId:
            payment.id,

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
      In manual mode no PaymentAllocation records
      are created here.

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

      duplicate: false,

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