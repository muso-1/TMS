const prisma = require('../../lib/prisma')

const {
  syncRentBillFinancials
} = require('../syncRentBillFinancials')

const {
  syncWaterBillFinancials
} = require('../syncWaterBillFinancials')

const {
  syncPaymentFinancials
} = require('../syncPaymentFinancials')

const { logAction } = require('../auditService')
const AUDIT_ACTIONS = require('../../utils/auditActions')
const AUDIT_ENTITIES = require('../../utils/auditEntities')


function getAllocationTarget({
  billType,
  billId
}) {

  if (billType === 'rent') {
    return {
      rentBillId: billId
    }
  }

  if (billType === 'water') {
    return {
      waterBillId: billId
    }
  }

  throw new Error(
    `Unsupported allocation bill type: ${billType}`
  )
}

async function manualAllocatePayment({
  paymentId,
  billType,
  billId,
  amount,
  userId,
  userEmail,
  ipAddress,
  note
}) {

  const allocationAmount =
    Number(amount)

  if (
    !Number.isFinite(allocationAmount) ||
    allocationAmount <= 0
  ) {
    throw new Error(
      'Allocation amount must be greater than zero'
    )
  }

  if (!userId) {
    throw new Error(
      'Authorized user is required'
    )
  }

  return prisma.$transaction(async (tx) => {

    // ==================================================
    // FETCH PAYMENT
    // ==================================================

    const payment =
      await tx.payment.findUnique({
        where: {
          id: paymentId
        }
      })

    if (!payment) {
      throw new Error(
        'Payment not found'
      )
    }

    if (payment.isReversed) {
      throw new Error(
        'Cannot allocate a reversed payment'
      )
    }

    // ==================================================
    // CHECK UNAPPLIED PAYMENT
    // ==================================================

    if (
      Number(payment.unappliedAmount || 0)
      < allocationAmount
    ) {
      throw new Error(
        'Allocation amount exceeds unapplied payment amount'
      )
    }

    // ==================================================
    // FETCH BILL
    // ==================================================

    const bill =
      await getBillForAllocation({
        tx,
        tenantId: payment.tenantId,
        billType,
        billId
      })

    // ==================================================
    // CHECK BILL
    // ==================================================

    if (bill.isVoided) {
      throw new Error(
        'Cannot allocate payment to a voided bill'
      )
    }

    const outstandingAmount =
      Number(
        bill.outstandingAmount || 0
      )

    if (
      outstandingAmount <= 0
    ) {
      throw new Error(
        'Bill has no outstanding balance'
      )
    }

    if (
      allocationAmount >
      outstandingAmount
    ) {
      throw new Error(
        'Allocation amount exceeds bill outstanding balance'
      )
    }

    // ==================================================
    // DETERMINE TARGET
    // ==================================================

    const allocationTarget =
      getAllocationTarget({
        billType,
        billId
      })

    // ==================================================
    // CREATE MANUAL ALLOCATION
    // ==================================================

    const allocation =
      await tx.paymentAllocation.create({
        data: {
          paymentId,
          billType,
          amount:
            allocationAmount,
          allocationSource:
            'manual',
          ...allocationTarget
        }
      })

    // ==================================================
    // SYNC BILL
    // ==================================================

    await syncBill(
      tx,
      billType,
      billId
    )

    // ==================================================
    // SYNC PAYMENT
    // ==================================================

    await syncPaymentFinancials(
      tx,
      paymentId
    )

    // ==================================================
    // AUDIT
    // ==================================================

    await logAction({
      tx,
      userId,
      userEmail,
      action:
        AUDIT_ACTIONS.MANUAL_PAYMENT_ALLOCATION,
      entityType:
        AUDIT_ENTITIES.PAYMENT_ALLOCATION,
      entityId:
        allocation.id,
      details: {
        paymentId,
        tenantId: payment.tenantId,
        billType,
        billId,
        amount:
          allocationAmount,
        note:
          note || null
      },
      ipAddress
    })

    return allocation
  })
}

async function getBillForAllocation({
  tx,
  tenantId,
  billType,
  billId
}) {

  if (billType === 'rent') {

    const bill =
      await tx.rentBill.findFirst({
        where: {
          id: billId,
          lease: {
            tenantId
          }
        }
      })

    if (!bill) {
      throw new Error(
        'Rent bill not found or does not belong to tenant'
      )
    }

    return bill
  }


  if (billType === 'water') {

    const bill =
      await tx.waterBill.findFirst({
        where: {
          id: billId,
          tenantId
        }
      })

    if (!bill) {
      throw new Error(
        'Water bill not found or does not belong to tenant'
      )
    }

    return bill
  }


  throw new Error(
    `Unsupported bill type: ${billType}`
  )
}

async function syncBill(
  tx,
  billType,
  billId
) {

  if (billType === 'rent') {

    await syncRentBillFinancials(
      tx,
      billId
    )

    return
  }

  if (billType === 'water') {

    await syncWaterBillFinancials(
      tx,
      billId
    )

    return
  }

  throw new Error(
    `Unsupported bill type: ${billType}`
  )
}

async function overridePaymentAllocation({
  allocationId,
  newBillType,
  newBillId,
  userId,
  userEmail,
  ipAddress,
  reason
}) {

  if (!userId) {
    throw new Error(
      'Authorized user is required'
    )
  }

  if (!reason || !reason.trim()) {
    throw new Error(
      'Override reason is required'
    )
  }

  return prisma.$transaction(async (tx) => {

    // ==================================================
    // FETCH ORIGINAL ALLOCATION
    // ==================================================

    const original =
      await tx.paymentAllocation.findUnique({
        where: {
          id: allocationId
        }
      })

    if (!original) {
      throw new Error(
        'Payment allocation not found'
      )
    }

    // ==================================================
    // PREVENT DOUBLE REVERSAL
    // ==================================================

    if (original.isReversed) {
      throw new Error(
        'Payment allocation has already been reversed'
      )
    }

    // ==================================================
    // ONLY AUTOMATIC ALLOCATIONS CAN BE OVERRIDDEN
    // ==================================================

    if (
      original.allocationSource !==
      'automatic'
    ) {
      throw new Error(
        'Only automatic allocations can be overridden'
      )
    }

    // ==================================================
    // FETCH PAYMENT
    // ==================================================

    const payment =
      await tx.payment.findUnique({
        where: {
          id: original.paymentId
        }
      })

    if (!payment) {
      throw new Error(
        'Payment associated with allocation not found'
      )
    }

    if (payment.isReversed) {
      throw new Error(
        'Cannot override allocation from a reversed payment'
      )
    }

    // ==================================================
    // VALIDATE NEW BILL
    // ==================================================

    const newBill =
      await getBillForAllocation({
        tx,
        tenantId: payment.tenantId,
        billType: newBillType,
        billId: newBillId
      })

    if (newBill.isVoided) {
      throw new Error(
        'Cannot allocate to a voided bill'
      )
    }

    const newBillOutstanding =
      Number(
        newBill.outstandingAmount || 0
      )

    if (
      newBillOutstanding <= 0
    ) {
      throw new Error(
        'New bill has no outstanding balance'
      )
    }

    if (
      Number(original.amount) >
      newBillOutstanding
    ) {
      throw new Error(
        'Original allocation amount exceeds new bill outstanding balance'
      )
    }

    // ==================================================
    // REVERSE ORIGINAL ALLOCATION
    // ==================================================

    await tx.paymentAllocation.update({
      where: {
        id: original.id
      },
      data: {
        isReversed: true,
        reversedAt:
          new Date(),
        reversalReason:
          reason
      }
    })

    // ==================================================
    // SYNC ORIGINAL BILL
    // ==================================================

    await syncBill(
      tx,
      original.billType,
      getOriginalBillId(original)
    )

    // ==================================================
    // CREATE REPLACEMENT ALLOCATION
    // ==================================================

    const allocationTarget =
      getAllocationTarget({
        billType:
          newBillType,

        billId:
          newBillId
      })

    const replacement =
      await tx.paymentAllocation.create({
        data: {
          paymentId:
            original.paymentId,
          billType:
            newBillType,
          amount:
            original.amount,
          allocationSource:
            'override',
          ...allocationTarget
        }
      })

    // ==================================================
    // SYNC NEW BILL
    // ==================================================

    await syncBill(
      tx,
      newBillType,
      newBillId
    )

    // ==================================================
    // SYNC PAYMENT
    // ==================================================

    await syncPaymentFinancials(
      tx,
      original.paymentId
    )

    // ==================================================
    // AUDIT
    // ==================================================

    await logAction({
      tx,
      userId,
      userEmail,
      action:
        AUDIT_ACTIONS.OVERRIDE_PAYMENT_ALLOCATION,
      entityType:
        AUDIT_ENTITIES.PAYMENT_ALLOCATION,
      entityId:
        replacement.id,
      details: {
        paymentId:
          original.paymentId,
        originalAllocationId:
          original.id,
        originalBillType:
          original.billType,
        originalBillId:
          getOriginalBillId(original),
        newBillType,
        newBillId,
        amount:
          original.amount,
        reason
      },
      ipAddress
    })

    return {
      reversedAllocation:
        original,

      replacementAllocation:
        replacement
    }
  })
}

function getOriginalBillId(
  allocation
) {

  if (
    allocation.billType ===
    'rent'
  ) {
    return allocation.rentBillId
  }

  if (
    allocation.billType ===
    'water'
  ) {
    return allocation.waterBillId
  }

  throw new Error(
    `Unsupported allocation bill type: ${allocation.billType}`
  )
}

module.exports = {
  manualAllocatePayment,
  overridePaymentAllocation
}