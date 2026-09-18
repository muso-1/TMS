const {
  getBillPriority
} = require('./paymentAllocationPolicy')

const {
  syncRentBillFinancials
} = require('../syncRentBillFinancials')

const {
  syncWaterBillFinancials
} = require('../syncWaterBillFinancials')

const { logAction } = require('../auditService')
const AUDIT_ACTIONS = require('../../utils/auditActions')
const AUDIT_ENTITIES = require('../../utils/auditEntities')


// ======================================================
// AUTOMATIC PAYMENT ALLOCATION
// ======================================================

async function allocatePaymentAutomatically({
  tx,
  paymentId,
  tenantId,
  paymentAmount,
  policy,
  auditContext
}) {

  let remaining = Number(paymentAmount)

  const allocations = []

  // ====================================================
  // FETCH ELIGIBLE RENT BILLS
  // ====================================================

  const rentBills =
    await tx.rentBill.findMany({
      where: {

        lease: {
          tenantId
        },

        isVoided: false,

        status: {
          in: [
            'unpaid',
            'partially_paid',
            'overdue'
          ]
        },

        outstandingAmount: {
          gt: 0
        }
      }
    })

  // ====================================================
  // FETCH ELIGIBLE WATER BILLS
  // ====================================================

  const waterBills =
    await tx.waterBill.findMany({
      where: {

        tenantId,

        isVoided: false,

        status: {
          in: [
            'unpaid',
            'partially_paid',
            'overdue'
          ]
        },

        outstandingAmount: {
          gt: 0
        }
      },

      include: {
        unit: {
          select: {
            waterServiceStatus: true
          }
        }
      }
    })

  // ====================================================
  // BUILD UNIFIED BILL LIST
  // ====================================================

  const bills = [

    // --------------------------------------------------
    // RENT
    // --------------------------------------------------

    ...rentBills.map((bill) => {

      const priority =
        getBillPriority({
          type: 'rent',
          priorities: policy.priorities
        })

      return {
        ...bill,

        type: 'rent',

        allocationPriority:
          priority
      }
    }),

    // --------------------------------------------------
    // WATER
    // --------------------------------------------------

    ...waterBills.map((bill) => {

      const waterServiceStatus =
        bill.unit.waterServiceStatus

      const priority =
        getBillPriority({
          type: 'water',

          waterServiceStatus,

          priorities:
            policy.priorities
        })

      return {
        ...bill,

        type: 'water',

        waterServiceStatus,

        allocationPriority:
          priority
      }
    })

  ]

  // ====================================================
  // SORT
  //
  // 1. Allocation priority
  // 2. Due date
  // 3. Created date
  //
  // This gives:
  //
  // Priority first
  // FIFO within priority
  // ====================================================

  bills.sort((a, b) => {

    // ----------------------------------------------
    // PRIORITY
    // ----------------------------------------------

    if (
      a.allocationPriority !==
      b.allocationPriority
    ) {
      return (
        a.allocationPriority -
        b.allocationPriority
      )
    }

    // ----------------------------------------------
    // FIFO BY DUE DATE
    // ----------------------------------------------

    const dueDateDifference =
      new Date(a.dueDate) -
      new Date(b.dueDate)

    if (
      dueDateDifference !== 0
    ) {
      return dueDateDifference
    }

    // ----------------------------------------------
    // FALLBACK FIFO
    // ----------------------------------------------

    return (
      new Date(a.createdAt) -
      new Date(b.createdAt)
    )
  })

  function getAllocationTarget(bill) {

    if (
      bill.type === 'rent' ||
      bill.type === 'deposit'
    ) {
      return {
        rentBillId: bill.id
      }
    }

    if (bill.type === 'water') {
      return {
        waterBillId: bill.id
      }
    }

    throw new Error(
      `Unsupported automatic allocation bill type: ${bill.type}`
    )
  }

  // ====================================================
  // ALLOCATION LOOP
  // ====================================================

  for (const bill of bills) {

    // ----------------------------------------------
    // PAYMENT FULLY ALLOCATED
    // ----------------------------------------------

    if (remaining <= 0) {
      break
    }

    // ----------------------------------------------
    // EXTRA SAFETY
    // ----------------------------------------------

    if (bill.isVoided) {
      continue
    }

    // ----------------------------------------------
    // CURRENT BILL BALANCE
    // ----------------------------------------------

    const billBalance =
      Number(
        bill.outstandingAmount || 0
      )

    if (billBalance <= 0) {
      continue
    }

    // ----------------------------------------------
    // DETERMINE AMOUNT
    // ----------------------------------------------

    const toApply =
      Math.min(
        remaining,
        billBalance
      )

    // ----------------------------------------------
    // CREATE PAYMENT ALLOCATION
    // ----------------------------------------------
    

    const allocationTarget =
        getAllocationTarget(bill)

    const allocation =
      await tx.paymentAllocation.create({
        data: {
          paymentId,
          billType: bill.type,
          amount: toApply,
          allocationSource: 'automatic',
          ...allocationTarget
        }
      })

    await logAction({
      tx,
      userId:
        auditContext.userId,
      userEmail:
        auditContext.userEmail,
      action:
        AUDIT_ACTIONS.AUTOMATIC_PAYMENT_ALLOCATION,
      entityType:
        AUDIT_ENTITIES.PAYMENT_ALLOCATION,
      entityId:
        allocation.id,
      ipAddress:
        auditContext.ipAddress,
      details: {
        paymentId,
        tenantId,
        billType:
          bill.type,
        billId:
          bill.id,
        amount:
          toApply,
        allocationSource:
          'automatic',
        priority:
          bill.allocationPriority,
        waterServiceStatus:
          bill.waterServiceStatus || null
      }
    })

    // ----------------------------------------------
    // RECORD RESULT
    // ----------------------------------------------

    allocations.push({

      billId:
        bill.id,

      type:
        bill.type,

      applied:
        toApply
    })

    // ----------------------------------------------
    // REDUCE REMAINING PAYMENT
    // ----------------------------------------------

    remaining -= toApply

    // ----------------------------------------------
    // SYNCHRONIZE BILL
    // ----------------------------------------------

    if (
      bill.type === 'rent'
    ) {

      await syncRentBillFinancials(
        tx,
        bill.id
      )

    } else {

      await syncWaterBillFinancials(
        tx,
        bill.id
      )
    }
  }

  // ====================================================
  // RETURN ALLOCATION RESULTS
  // ====================================================

  return allocations
}


module.exports = {
  allocatePaymentAutomatically
}