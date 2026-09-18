const {
  applyAvailableCreditToBill
} = require('../payments/applyAvailableCredit')

const {
  syncRentBillFinancials
} = require('../syncRentBillFinancials')

const auditService = require('../auditService')

const AUDIT_ACTIONS =
  require('../../utils/auditActions')

const AUDIT_ENTITIES =
  require('../../utils/auditEntities')

const {
  deriveLeaseStatus
} = require('../../utils/leaseStatus')


async function createRentBillWithCredit({
  tx,
  leaseId,
  dueDate,
  auditContext
}) {

  // ==========================================================
  // 1. LOAD LEASE INSIDE TRANSACTION
  // ==========================================================

  const lease = await tx.lease.findUnique({
    where: {
      id: leaseId
    }
  })

  if (!lease) {
    const error = new Error('Lease not found')
    error.statusCode = 404
    throw error
  }


  // ==========================================================
  // 2. DERIVE EFFECTIVE LEASE STATUS
  // ==========================================================

  const effectiveStatus =
    deriveLeaseStatus(lease)


  // ==========================================================
  // 3. VERIFY LEASE CAN BE BILLED
  // ==========================================================

  if (effectiveStatus !== 'active') {

    const error = new Error(
      `Cannot create rent bill for lease with status: ${effectiveStatus}`
    )

    error.statusCode = 409

    throw error
  }


  // ==========================================================
  // 4. USE LEASE'S CURRENT MONTHLY RENT
  // ==========================================================

  const amount = lease.monthlyRent


  // ==========================================================
  // 5. CREATE BILL
  // ==========================================================

  const bill = await tx.rentBill.create({
    data: {
      leaseId: lease.id,

      amount,

      dueDate,

      status: 'unpaid',

      totalRentPaid: 0,

      outstandingAmount: amount,

      paidAt: null,

      isVoided: false
    }
  })


  // ==========================================================
  // 6. APPLY AVAILABLE TENANT CREDIT
  // ==========================================================

  await applyAvailableCreditToBill({
    tx,

    tenantId: lease.tenantId,

    billType: 'rent',

    billId: bill.id,

    billAmount: amount
  })


  // ==========================================================
  // 7. SYNC BILL FINANCIALS
  // ==========================================================

  await syncRentBillFinancials(
    tx,
    bill.id
  )


  // ==========================================================
  // 8. AUDIT
  // ==========================================================

  await auditService.logAction({

    tx,

    userId: auditContext.userId,

    userEmail: auditContext.userEmail,

    action:
      AUDIT_ACTIONS.CREATE_RENT_BILL,

    entityType:
      AUDIT_ENTITIES.RENT_BILL,

    entityId: bill.id,

    ipAddress:
      auditContext.ipAddress,

    details: {
      tenantId: lease.tenantId,

      leaseId: lease.id,

      amount: bill.amount,

      dueDate: bill.dueDate,

      leaseStatus: effectiveStatus
    }
  })


  return bill
}


module.exports = {
  createRentBillWithCredit
}