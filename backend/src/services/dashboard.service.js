
const prisma = require('../lib/prisma')

// ==========================================
// Date filters
// ==========================================

// Filter bills by their creation date.
// Used for monthly billing activity.
function buildCreatedAtFilter(from, toExclusive) {
  if (!from || !toExclusive) return {}

  return {
    createdAt: {
      gte: from,
      lt: toExclusive,
    },
  }
}


// ==========================================
// Calculate bill summary
// ==========================================

function calculateBillSummary(bills, allocations, now = new Date()) {
  const paidMap = new Map()

  for (const allocation of allocations) {
    const billId =
      allocation.rentBillId ?? allocation.waterBillId

    if (!billId) continue

    paidMap.set(
      billId,
      (paidMap.get(billId) ?? 0) + allocation.amount
    )
  }

  let billed = 0
  let paid = 0
  let outstanding = 0

  const counts = {
    fullyPaid: 0,
    partiallyPaid: 0,
    unpaid: 0,
    overdue: 0,
  }

  for (const bill of bills) {
    const billPaid = paidMap.get(bill.id) ?? 0

    const billOutstanding = Math.max(
      bill.amount - billPaid,
      0
    )

    billed += bill.amount
    paid += billPaid
    outstanding += billOutstanding

    if (billOutstanding <= 0) {
      counts.fullyPaid++
    } else if (billPaid > 0) {
      counts.partiallyPaid++
    } else if (bill.dueDate < now) {
      counts.overdue++
    } else {
      counts.unpaid++
    }
  }

  return {
    billed,
    paid,
    outstanding,
    ...counts,
  }
}


// ==========================================
// Rent summary
// ==========================================

async function getRentSummary(
  from,
  toExclusive,
  tenantId
) {
  const where = {
    isVoided: false,
    ...buildCreatedAtFilter(from, toExclusive),
  }

  if (tenantId) {
    where.lease = {
      tenantId,
    }
  }

  const bills = await prisma.rentBill.findMany({
    where,
    select: {
      id: true,
      amount: true,
      dueDate: true,
    },
  })

  const billIds = bills.map(bill => bill.id)

  if (billIds.length === 0) {
    return calculateBillSummary([], [])
  }

  const allocations =
    await prisma.paymentAllocation.findMany({
      where: {
        billType: 'rent',
        rentBillId: {
          in: billIds,
        },
        isReversed: false,
      },
      select: {
        rentBillId: true,
        amount: true,
      },
    })

  return calculateBillSummary(bills, allocations)
}


// ==========================================
// Water summary
// ==========================================

async function getWaterSummary(
  from,
  toExclusive,
  tenantId
) {
  const where = {
    isVoided: false,
    ...buildCreatedAtFilter(from, toExclusive),
  }

  if (tenantId) {
    where.tenantId = tenantId
  }

  const bills = await prisma.waterBill.findMany({
    where,
    select: {
      id: true,
      amount: true,
      dueDate: true,
    },
  })

  const billIds = bills.map(bill => bill.id)

  if (billIds.length === 0) {
    return calculateBillSummary([], [])
  }

  const allocations =
    await prisma.paymentAllocation.findMany({
      where: {
        billType: 'water',
        waterBillId: {
          in: billIds,
        },
        isReversed: false,
      },
      select: {
        waterBillId: true,
        amount: true,
      },
    })

  return calculateBillSummary(bills, allocations)
}


// ==========================================
// Payments received during selected period
// ==========================================

async function getPaymentsReceivedByPeriod(
  from,
  toExclusive,
  tenantId
) {
  const where = {
    isReversed: false,
    paidAt: {
      gte: from,
      lt: toExclusive,
    },
  }

  if (tenantId) {
    where.tenantId = tenantId
  }

  const result = await prisma.payment.aggregate({
    where,
    _sum: {
      amountReceived: true,
    },
  })

  return result._sum.amountReceived ?? 0
}


// ==========================================
// Allocations created during selected period
// ==========================================

async function getAllocationsCreatedByPeriod(
  from,
  toExclusive,
  tenantId
) {
  const rentBillFilter = {
    isVoided: false,
  }

  const waterBillFilter = {
    isVoided: false,
  }

  if (tenantId) {
    rentBillFilter.lease = {
      tenantId,
    }

    waterBillFilter.tenantId = tenantId
  }

  const allocationDate = {
    gte: from,
    lt: toExclusive,
  }

  const [rentAllocations, waterAllocations] =
    await Promise.all([
      prisma.paymentAllocation.aggregate({
        where: {
          billType: 'rent',
          isReversed: false,
          createdAt: allocationDate,
          rentBill: rentBillFilter,
        },
        _sum: {
          amount: true,
        },
      }),

      prisma.paymentAllocation.aggregate({
        where: {
          billType: 'water',
          isReversed: false,
          createdAt: allocationDate,
          waterBill: waterBillFilter,
        },
        _sum: {
          amount: true,
        },
      }),
    ])

  const rent =
    rentAllocations._sum.amount ?? 0

  const water =
    waterAllocations._sum.amount ?? 0

  return {
    rent,
    water,
    total: rent + water,
  }
}


module.exports = {
  getRentSummary,
  getWaterSummary,
  getPaymentsReceivedByPeriod,
  getAllocationsCreatedByPeriod,
}
