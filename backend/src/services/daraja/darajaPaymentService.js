const prisma = require('../../lib/prisma')

const {
  applyPayment
} = require('../payments/applyPayments')

const {
  logAction
} = require('../auditService')

const AUDIT_ACTIONS =
  require('../../utils/auditActions')

const AUDIT_ENTITIES =
  require('../../utils/auditEntities')

const PAYMENT_PROVIDER = 'MPESA_C2B'


function parseDarajaDate(value) {

  if (!value) {
    return new Date()
  }

  if (
    typeof value !== 'string' ||
    !/^\d{14}$/.test(value)
  ) {
    throw new Error(
      'Invalid Daraja transaction timestamp'
    )
  }

  const year =
    Number(value.substring(0, 4))

  const month =
    Number(value.substring(4, 6))

  const day =
    Number(value.substring(6, 8))

  const hour =
    Number(value.substring(8, 10))

  const minute =
    Number(value.substring(10, 12))

  const second =
    Number(value.substring(12, 14))

  return new Date(
    `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` +
    `T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}` +
    '+03:00'
  )
}


async function processC2BPayment({
  payload,
  ipAddress
}) {

  const {
    TransID,
    TransTime,
    TransAmount,
    BillRefNumber,
    MSISDN
  } = payload


  // =====================================================
  // VALIDATE REQUIRED DATA
  // =====================================================

  if (!TransID) {
    throw new Error(
      'Missing M-PESA transaction ID'
    )
  }

  if (!BillRefNumber) {
    throw new Error(
      'Missing M-PESA account reference'
    )
  }

  const amount =
    Number(TransAmount)

  if (
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    throw new Error(
      'Invalid M-PESA amount'
    )
  }


  const paidAt =
    parseDarajaDate(TransTime)


  // =====================================================
  // CREATE WEBHOOK + AUDIT
  // IN ONE TRANSACTION
  // =====================================================

  let webhook

  try {

    webhook =
      await prisma.$transaction(
        async (tx) => {

          // ---------------------------------------------
          // CREATE WEBHOOK
          // ---------------------------------------------

          const createdWebhook =
            await tx.paymentWebhook.create({
              data: {

                provider:
                  PAYMENT_PROVIDER,

                providerReference:
                  TransID,

                payload,

                status:
                  'RECEIVED'
              }
            })


          // ---------------------------------------------
          // AUDIT WEBHOOK RECEIPT
          // ---------------------------------------------

          await logAction({

            tx,

            userId:
              null,

            userEmail:
              'daraja@system',

            action:
              AUDIT_ACTIONS.RECEIVE_PAYMENT_WEBHOOK,

            entityType:
              AUDIT_ENTITIES.PAYMENT_WEBHOOK,

            entityId:
              createdWebhook.id,

            ipAddress:
              ipAddress || null,

            details: {

              provider:
                PAYMENT_PROVIDER,

              providerReference:
                TransID,

              amount,

              tenantReference:
                BillRefNumber,

              msisdn:
                MSISDN || null
            }
          })


          return createdWebhook
        }
      )

  } catch (error) {

    // ===================================================
    // CONCURRENT DUPLICATE CALLBACK
    //
    // The database unique constraint is authoritative.
    // ===================================================

    if (error.code === 'P2002') {

      const existingWebhook =
        await prisma.paymentWebhook.findUnique({
          where: {
            provider_providerReference: {

              provider:
                PAYMENT_PROVIDER,

              providerReference:
                TransID
            }
          }
        })


      if (existingWebhook) {

        return {

          duplicate: true,

          webhookId:
            existingWebhook.id,

          paymentId:
            existingWebhook.paymentId,

          status:
            existingWebhook.status
        }
      }
    }

    throw error
  }


  // =====================================================
  // MARK PROCESSING
  // =====================================================

  await prisma.paymentWebhook.update({

    where: {
      id: webhook.id
    },

    data: {
      status:
        'PROCESSING'
    }
  })


  try {

    // ===================================================
    // RESOLVE TENANT
    // ===================================================

    const tenant =
      await prisma.tenant.findUnique({

        where: {
          paymentReference:
            BillRefNumber
        },

        select: {
          id: true,
        }
      })


    if (!tenant) {
      throw new Error(
        'No tenant found for M-PESA account reference'
      )
    }


    // ===================================================
    // APPLY PAYMENT
    // ===================================================

    const result =
      await applyPayment({

        tenantId:
          tenant.id,

        amount,

        paidAt,

        method:
          'mpesa',

        reference:
          BillRefNumber,

        provider:
          PAYMENT_PROVIDER,

        providerReference:
          TransID,

        note:
          `M-PESA C2B payment from ${MSISDN || 'unknown'}`,

        auditContext: {

          userId:
            null,

          userEmail:
            'daraja@system',

          ipAddress:
            ipAddress || null
        }
      })


    // ===================================================
    // MARK WEBHOOK PROCESSED
    // ===================================================

    await prisma.paymentWebhook.update({

      where: {
        id: webhook.id
      },

      data: {

        status:
          'PROCESSED',

        processedAt:
          new Date(),

        paymentId:
          result.paymentId,

        errorMessage:
          null
      }
    })


    return {

      duplicate: false,

      webhookId:
        webhook.id,

      ...result
    }


  } catch (error) {

    // ===================================================
    // RECORD FAILURE
    // ===================================================

    await prisma.paymentWebhook.update({

      where: {
        id: webhook.id
      },

      data: {

        status:
          'FAILED',

        errorMessage:
          error.message
      }
    })

    throw error
  }
}


module.exports = {
  processC2BPayment
}