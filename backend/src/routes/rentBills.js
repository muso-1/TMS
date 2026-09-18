const { Router } = require('express')
const { PrismaClient } = require('@prisma/client')

const { createRentBillWithCredit } = require('../services/rent/rentBillService')

const { 
  syncRentBillFinancials,
  buildRentBillResponse, 
} = require('../services/syncRentBillFinancials')

const { syncPaymentFinancials } = require('../services/syncPaymentFinancials')

const authenticate =  require('../middleware/authenticate')

const { requirePermission } = require('../middleware/permissions')

const { logAction } = require('../services/auditService')

const validate = require('../middleware/validate')
const { 
  createRentBillSchema,
  rentBillIdParamSchema,
  voidBillSchema
 } = require('../schemas/rentBill.schema')

const { financialLimiter } = require('../middleware/rateLimit')

const prisma = new PrismaClient()
const rentBillsRouter = Router()

// =====================================================
// LIST RENT BILLS
// =====================================================

rentBillsRouter.get('/', authenticate, async (req, res) => {
  try {

    const bills = await prisma.rentBill.findMany({
      include: {
        lease: {
          include: {
            tenant: true,
            unit: true,
          },
        },
      },

      orderBy: [
        { dueDate: 'desc' },
      ],
    })

    res.json(
      bills.map(buildRentBillResponse)
    )

  } catch (e) {

    console.error(
      'Error fetching rent bills:',
      e
    )

    res.status(500).json({
      error: e.message,
    })
  }
})


// =====================================================
// GET SINGLE RENT BILL
// =====================================================

rentBillsRouter.get('/:id', authenticate, async (req, res) => {
  try {

    const id = Number(req.params.id)

    const bill = await prisma.rentBill.findFirst({
      where: { id },

      include: {
        lease: {
          include: {
            tenant: true,
            unit: true,
          },
        },

        allocations: {
          where: {
            isReversed: false,
          },

          include: {
            payment: true,
          },
        },
      },
    })

    if (!bill) {
      return res.status(404).json({
        error: 'Rent bill not found',
      })
    }

    res.json({
      ...buildRentBillResponse(bill),
      allocations: bill.allocations,
    })

  } catch (e) {

    console.error(
      'Error fetching rent bill:',
      e
    )

    res.status(500).json({
      error: e.message,
    })
  }
})


// =====================================================
// CREATE RENT BILL
// =====================================================

rentBillsRouter.post(
  '/',
  authenticate,
  requirePermission('CREATE_BILL'),
  validate(createRentBillSchema),
  async (req, res) => {

    try {

      const {
        leaseId,
        dueDate
      } = req.body


      // ======================================================
      // CREATE BILL
      // ======================================================

      const bill =
        await prisma.$transaction(async tx => {

          return createRentBillWithCredit({
            tx,

            leaseId,

            dueDate,

            auditContext: {
              userId: req.user.id,
              userEmail: req.user.email,
              ipAddress: req.ip
            }
          })

        })


      // ======================================================
      // LOAD FULL BILL FOR RESPONSE
      // ======================================================

      const fullBill =
        await prisma.rentBill.findUnique({
          where: {
            id: bill.id
          },

          include: {
            lease: {
              include: {
                tenant: true,
                unit: true
              }
            }
          }
        })


      // ======================================================
      // RESPONSE
      // ======================================================

      res.status(201).json(
        buildRentBillResponse(fullBill)
      )

    } catch (error) {

      console.error(
        'Error creating rent bill:',
        error
      )

      res.status(
        error.statusCode || 500
      ).json({
        error:
          error.message ||
          'Failed to create rent bill'
      })
    }
  }
)


// =====================================================
// VOID RENT BILL
// =====================================================

rentBillsRouter.patch('/:id/void', financialLimiter, authenticate, requirePermission('VOID_BILL'), validate(voidBillSchema), async (req, res) => {
  try {

    const id = Number(req.params.id)

    const { reason } = req.body || {}

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        error: 'Void reason is required',
      })
    }

    await prisma.$transaction(async (tx) => {

      // ============================================
      // 1. FIND BILL
      // ============================================

      const bill =
        await tx.rentBill.findFirst({
          where: {
            id,
            isVoided: false,
          },

          include: {
            lease: true,
          },
        })

      if (!bill) {
        throw new Error(
          'Active rent bill not found'
        )
      }

      // ============================================
      // 2. ENSURE LATEST BILL ONLY
      // ============================================

      const latestBill =
        await tx.rentBill.findFirst({
          where: {
            leaseId: bill.leaseId,
            isVoided: false,
          },

          orderBy: [
            { dueDate: 'desc' },
            { createdAt: 'desc' },
          ],
        })

      if (!latestBill || latestBill.id !== bill.id) {
        throw new Error(
          'Only the latest rent bill can be voided'
        )
      }

      // ============================================
      // 3. FETCH ACTIVE ALLOCATIONS
      // ============================================

      const allocations =
        await tx.paymentAllocation.findMany({
          where: {
            rentBillId: bill.id,
            isReversed: false,
          },
        })

      // ============================================
      // 4. REVERSE ALLOCATIONS
      // ============================================

      const affectedPayments = new Set()

      for (const allocation of allocations) {

        await tx.paymentAllocation.update({
          where: {
            id: allocation.id,
          },

          data: {
            isReversed: true,
            reversedAt: new Date(),
            reversalReason:
              `Rent bill voided: ${reason.trim()}`,
          },
        })

        if (allocation.paymentId) {
          affectedPayments.add(
            allocation.paymentId
          )
        }
      }

      // ============================================
      // 5. SYNC PAYMENTS
      // ============================================

      for (const paymentId of affectedPayments) {
        await syncPaymentFinancials(
          tx,
          paymentId
        )
      }

      // ============================================
      // 6. VOID BILL
      // ============================================

      await tx.rentBill.update({
        where: {
          id: bill.id,
        },

        data: {
          isVoided: true,
          voidedAt: new Date(),
          voidReason: reason.trim(),
        },
      })

      // ============================================
      // 7. SYNC BILL SNAPSHOT
      // ============================================

      await syncRentBillFinancials(
        tx,
        bill.id
      )

      // ============================================
      // 8. AUDIT VOID RENTBILL ACTION
      // ============================================

      await logAction({
        tx,
        userId: req.user.id,
        userEmail: req.user.email,
        action: AUDIT_ACTIONS.VOID_RENT_BILL,
        entityType: AUDIT_ENTITIES.RENT_BILL,
        entityId: rentBill.id,
        ipAddress: req.ip,
        details: {
          reason: reason
        }
      });
    })

    res.json({
      message:
        'Rent bill voided successfully',
    })

  } catch (e) {

    console.error(
      'Error voiding rent bill:',
      e
    )

    res.status(400).json({
      error: e.message,
    })
  }
})

module.exports = rentBillsRouter
