const { Router } = require('express')
const prisma = require('../lib/prisma')

const { applyPayment } =
  require('../services/payments/applyPayments')

const {
  syncPaymentFinancials
} = require('../services/syncPaymentFinancials')

const {
  syncRentBillFinancials
} = require('../services/syncRentBillFinancials')

const {
  syncWaterBillFinancials
} = require('../services/syncWaterBillFinancials')

const authenticate =
  require('../middleware/authenticate')

const {
  requirePermission
} = require('../middleware/permissions')

const {
  manualAllocatePayment,
  overridePaymentAllocation
} = require('../services/payments/paymentAllocationService')

const {
  logAction
} = require('../services/auditService')

const AUDIT_ACTIONS =
  require('../utils/auditActions')

const AUDIT_ENTITIES =
  require('../utils/auditEntities')

const validate =
  require('../middleware/validate')

const {
  createPaymentSchema
} = require('../schemas/payment.schema')

const {
  financialLimiter
} = require('../middleware/rateLimit')

const paymentsRouter = Router()


// ======================================================
// LIST PAYMENTS
// ======================================================

paymentsRouter.get(
  '/',
  authenticate,
  async (req, res) => {

    try {

      const page =
        Math.max(
          Number(req.query.page ?? 1),
          1
        )

      const pageSize =
        Math.min(
          Math.max(
            Number(req.query.pageSize ?? 20),
            1
          ),
          100
        )

      const skip =
        (page - 1) * pageSize

      const tenantId =
        req.query.tenantId
          ? Number(req.query.tenantId)
          : undefined

      const from =
        req.query.from
          ? new Date(req.query.from)
          : undefined

      const to =
        req.query.to
          ? new Date(req.query.to)
          : undefined

      const search =
        req.query.search?.trim()

      const provider =
        req.query.provider?.trim()

      const includeReversed =
        req.query.includeReversed === 'true'


      // ==================================================
      // SAFE WHERE BUILDER
      // ==================================================

      const where = {
        AND: [

          // ------------------------------------------------
          // Exclude reversed unless explicitly requested
          // ------------------------------------------------

          !includeReversed
            ? { isReversed: false }
            : {},


          // ------------------------------------------------
          // Tenant
          // ------------------------------------------------

          tenantId
            ? { tenantId }
            : {},


          // ------------------------------------------------
          // Provider
          // ------------------------------------------------

          provider
            ? { provider }
            : {},


          // ------------------------------------------------
          // Date range
          // ------------------------------------------------

          from || to
            ? {
                paidAt: {
                  ...(from && { gte: from }),
                  ...(to && { lte: to })
                }
              }
            : {},


          // ------------------------------------------------
          // Search
          // ------------------------------------------------

          search
            ? {
                OR: [

                  // TMS reference
                  {
                    reference: {
                      contains: search,
                      mode: 'insensitive'
                    }
                  },

                  // Provider transaction reference
                  {
                    providerReference: {
                      contains: search,
                      mode: 'insensitive'
                    }
                  },

                  // Note
                  {
                    note: {
                      contains: search,
                      mode: 'insensitive'
                    }
                  },

                  // Tenant name
                  {
                    tenant: {
                      is: {
                        name: {
                          contains: search,
                          mode: 'insensitive'
                        }
                      }
                    }
                  }
                ]
              }
            : {}
        ]
      }


      const [
        items,
        total
      ] = await Promise.all([

        prisma.payment.findMany({

          where,

          orderBy: {
            paidAt: 'desc'
          },

          skip,
          take: pageSize,

          include: {

            tenant: true,

            allocations: {
              where: {
                isReversed: false
              }
            }

          }

        }),

        prisma.payment.count({
          where
        })

      ])


      res.json({
        page,
        pageSize,
        total,
        items
      })

    } catch (e) {

      console.error(
        'Error listing payments:',
        e
      )

      res.status(500).json({
        error: e.message
      })
    }
  }
)


// ======================================================
// GET SINGLE PAYMENT
// ======================================================

paymentsRouter.get(
  '/:id',
  authenticate,
  async (req, res) => {

    try {

      const id =
        Number(req.params.id)

      if (!Number.isInteger(id)) {
        return res.status(400).json({
          error: 'Invalid payment ID'
        })
      }


      const payment =
        await prisma.payment.findUnique({

          where: {
            id
          },

          include: {

            tenant: true,

            allocations: {
              where: {
                isReversed: false
              }
            },

            webhooks: true

          }

        })


      if (!payment) {
        return res.status(404).json({
          error: 'Payment not found'
        })
      }


      res.json(payment)

    } catch (e) {

      console.error(
        'Error fetching payment:',
        e
      )

      res.status(500).json({
        error: e.message
      })
    }
  }
)


// ======================================================
// CREATE MANUAL PAYMENT
// ======================================================
//
// This endpoint is for payments entered by an authenticated
// TMS user.
//
// External payments such as MPESA_C2B should enter the system
// through their provider webhook and eventually call
// applyPayment() with the appropriate provider.
// ======================================================

paymentsRouter.post(
  '/',
  authenticate,

  requirePermission(
    'RECORD_PAYMENT'
  ),

  financialLimiter,

  validate(
    createPaymentSchema
  ),

  async (req, res) => {

    try {

      const {
        tenantId,
        amount,
        paidAt,
        method,
        reference,
        note
      } = req.validated?.body || req.body


      if (
        !tenantId ||
        amount === undefined ||
        amount === null
      ) {

        return res.status(400).json({
          error:
            'tenantId and amount are required'
        })
      }


      const result =
        await applyPayment({

          tenantId:
            Number(tenantId),

          amount:
            Number(amount),

          paidAt:
            paidAt
              ? new Date(paidAt)
              : new Date(),

          method,

          // TMS/customer-facing reference
          reference,

          note,

          // Manual endpoint always creates
          // a MANUAL payment.
          provider:
            'MANUAL',

          providerReference:
            null,

          auditContext: {

            userId:
              req.user.id,

            userEmail:
              req.user.email,

            ipAddress:
              req.ip

          }

        })


      res.status(201).json(result)

    } catch (e) {

      console.error(
        'Error creating payment:',
        e
      )

      res.status(500).json({
        error: e.message
      })
    }
  }
)


// ======================================================
// MANUAL PAYMENT ALLOCATION
// ======================================================

paymentsRouter.post(
  '/:paymentId/allocate',

  authenticate,

  requirePermission(
    'ALLOCATE_PAYMENT'
  ),

  async (req, res, next) => {

    try {

      const result =
        await manualAllocatePayment({

          paymentId:
            Number(req.params.paymentId),

          billType:
            req.body.billType,

          billId:
            Number(req.body.billId),

          amount:
            req.body.amount,

          userId:
            req.user.id,

          userEmail:
            req.user.email,

          ipAddress:
            req.ip,

          note:
            req.body.note

        })


      res.json(result)

    } catch (error) {

      next(error)
    }
  }
)


// ======================================================
// OVERRIDE AUTOMATIC PAYMENT ALLOCATION
// ======================================================

paymentsRouter.post(
  '/allocations/:allocationId/override',

  authenticate,

  requirePermission(
    'OVERRIDE_PAYMENT_ALLOCATION'
  ),

  async (req, res, next) => {

    try {

      const result =
        await overridePaymentAllocation({

          allocationId:
            Number(
              req.params.allocationId
            ),

          newBillType:
            req.body.billType,

          newBillId:
            Number(
              req.body.billId
            ),

          userId:
            req.user.id,

          userEmail:
            req.user.email,

          ipAddress:
            req.ip,

          reason:
            req.body.reason

        })


      res.json(result)

    } catch (error) {

      next(error)
    }
  }
)


// ======================================================
// UPDATE PAYMENT
// Metadata-only update
// ======================================================
//
// Provider and providerReference are deliberately NOT
// editable here.
//
// They identify the origin/provider transaction and should
// remain immutable once the payment is recorded.
// ======================================================

paymentsRouter.patch(
  '/:id',

  authenticate,

  requirePermission(
    'UPDATE_PAYMENT'
  ),

  async (req, res) => {

    try {

      const id =
        Number(req.params.id)

      if (!Number.isInteger(id)) {
        return res.status(400).json({
          error: 'Invalid payment ID'
        })
      }


      const {
        paidAt,
        method,
        reference,
        note
      } = req.body


      const existing =
        await prisma.payment.findUnique({
          where: { id }
        })


      if (!existing) {
        return res.status(404).json({
          error: 'Payment not found'
        })
      }


      // --------------------------------------------------
      // Do not allow metadata changes to reversed payments
      // --------------------------------------------------

      if (existing.isReversed) {
        return res.status(409).json({
          error:
            'Reversed payments cannot be edited'
        })
      }


      const updated =
        await prisma.$transaction(
          async (tx) => {

            const payment =
              await tx.payment.update({

                where: { id },

                data: {

                  paidAt:
                    paidAt
                      ? new Date(paidAt)
                      : undefined,

                  method:
                    method ?? undefined,

                  reference:
                    reference ?? undefined,

                  note:
                    note ?? undefined

                },

                include: {

                  tenant: true,

                  allocations: {
                    where: {
                      isReversed: false
                    }
                  },

                  webhooks: true

                }

              })


            await logAction({

              tx,

              userId:
                req.user.id,

              userEmail:
                req.user.email,

              action:
                AUDIT_ACTIONS.UPDATE_PAYMENT,

              entityType:
                AUDIT_ENTITIES.PAYMENT,

              entityId:
                payment.id,

              ipAddress:
                req.ip,

              details: {

                paymentId:
                  payment.id,

                provider:
                  payment.provider,

                providerReference:
                  payment.providerReference,

                changes: {
                  paidAt,
                  method,
                  reference,
                  note
                }

              }

            })


            return payment
          }
        )


      res.json(updated)

    } catch (e) {

      console.error(
        'Payment update error:',
        e
      )

      res.status(500).json({
        error: e.message
      })
    }
  }
)


// ======================================================
// REVERSE PAYMENT
// ======================================================

paymentsRouter.patch(
  '/:id/reverse',

  financialLimiter,

  authenticate,

  requirePermission(
    'REVERSE_PAYMENT'
  ),

  async (req, res) => {

    try {

      const id =
        Number(req.params.id)

      if (!Number.isInteger(id)) {
        return res.status(400).json({
          error: 'Invalid payment ID'
        })
      }


      const userId =
        req.user.id

      const userEmail =
        req.user.email

      const ipAddress =
        req.ip ||
        req.headers['x-forwarded-for'] ||
        req.socket.remoteAddress


      const result =
        await prisma.$transaction(
          async (tx) => {

            const payment =
              await tx.payment.findUnique({

                where: { id },

                include: {

                  allocations: {
                    where: {
                      isReversed: false
                    }
                  }

                }

              })


            if (!payment) {
              throw new Error('NOT_FOUND')
            }


            if (payment.isReversed) {
              throw new Error(
                'ALREADY_REVERSED'
              )
            }


            const reversedAt =
              new Date()


            const affectedAllocations =
              payment.allocations


            // ==========================================
            // Reverse allocations
            // ==========================================

            for (
              const allocation
              of affectedAllocations
            ) {

              await tx.paymentAllocation.update({

                where: {
                  id: allocation.id
                },

                data: {

                  isReversed:
                    true,

                  reversedAt,

                  reversalReason:
                    `Payment reversed (#${payment.id})`

                }

              })

            }


            // ==========================================
            // Reverse payment
            // ==========================================

            await tx.payment.update({

              where: {
                id
              },

              data: {

                isReversed:
                  true,

                reversedAt,

                reversalReason:
                  'Payment manually reversed'

              }

            })


            // ==========================================
            // Refresh payment snapshot
            // ==========================================

            await syncPaymentFinancials(
              tx,
              payment.id
            )


            // ==========================================
            // Refresh affected bills
            // ==========================================

            for (
              const allocation
              of affectedAllocations
            ) {

              if (
                allocation.billType === 'rent' &&
                allocation.rentBillId
              ) {

                await syncRentBillFinancials(
                  tx,
                  allocation.rentBillId
                )

              }


              if (
                allocation.billType === 'water' &&
                allocation.waterBillId
              ) {

                await syncWaterBillFinancials(
                  tx,
                  allocation.waterBillId
                )

              }

            }


            // ==========================================
            // Audit
            // ==========================================

            await logAction({

              tx,

              userId,

              userEmail,

              action:
                AUDIT_ACTIONS.REVERSE_PAYMENT,

              entityType:
                AUDIT_ENTITIES.PAYMENT,

              entityId:
                payment.id,

              details: {

                paymentId:
                  payment.id,

                amount:
                  payment.amountReceived,

                provider:
                  payment.provider,

                providerReference:
                  payment.providerReference,

                allocationCount:
                  affectedAllocations.length,

                reversedAt

              },

              ipAddress

            })


            return {
              reversedPaymentId:
                id
            }

          }
        )


      res.json({
        ok: true,
        ...result
      })

    } catch (e) {

      if (
        e.message === 'NOT_FOUND'
      ) {

        return res.status(404).json({
          error:
            'Payment not found'
        })

      }


      if (
        e.message ===
        'ALREADY_REVERSED'
      ) {

        return res.status(409).json({
          error:
            'Payment has already been reversed'
        })

      }


      console.error(
        'Payment reversal error:',
        e
      )


      res.status(500).json({
        error: e.message
      })
    }
  }
)


module.exports = paymentsRouter