const express = require('express')
const router = express.Router()

const { resolveBillingPeriod } =
  require('../lib/period')

const {
  getRentSummary,
  getWaterSummary,
  getPaymentsReceivedByPeriod,
  getAllocationsCreatedByPeriod,
} = require('../services/dashboard.service')

const authenticate = require('../middleware/authenticate')


router.get('/summary', authenticate, async (req, res) => {
  try {
    const { billingPeriod } = req.query

    const tenantId =
      req.query.tenantId === undefined ||
      req.query.tenantId === ''
        ? undefined
        : Number(req.query.tenantId)

    if (
      tenantId !== undefined &&
      (!Number.isSafeInteger(tenantId) || tenantId <= 0)
    ) {
      return res.status(400).json({
        error: 'Invalid tenant ID',
      })
    }

    const {
      billingPeriod: selectedPeriod,
      from,
      toExclusive,
    } = resolveBillingPeriod(billingPeriod)

    const [
      rentSnapshot,
      waterSnapshot,
      paymentsReceived,
      allocationsCreated,
    ] = await Promise.all([
      // Billing activity during selected period
      getRentSummary(from, toExclusive, tenantId),

      getWaterSummary(from, toExclusive, tenantId),

      // Payments received during selected period
      getPaymentsReceivedByPeriod(
        from,
        toExclusive,
        tenantId
      ),

      // Allocations created during selected period
      getAllocationsCreatedByPeriod(
        from,
        toExclusive,
        tenantId
      ),
    ])

    // ==========================================
    // All-period receivables
    // ==========================================

    const [
      allRent,
      allWater,
    ] = await Promise.all([
      getRentSummary(null, null, tenantId),

      getWaterSummary(null, null, tenantId),
    ])

    const rent = {
      billed: rentSnapshot.billed,
      paid: rentSnapshot.paid,
      outstanding: rentSnapshot.outstanding,
    }

    const water = {
      billed: waterSnapshot.billed,
      paid: waterSnapshot.paid,
      outstanding: waterSnapshot.outstanding,
    }

    const totalOutstandingReceivables = {
      rent: allRent.outstanding,
      water: allWater.outstanding,
      total:
        allRent.outstanding +
        allWater.outstanding,
    }

    res.json({
      period: {
        billingPeriod: selectedPeriod,
        from,
        toExclusive,
      },

      paymentsReceived: {
        total: paymentsReceived,
      },

      allocationsCreated,

      rent,

      water,

      rentBills: {
        fullyPaid: rentSnapshot.fullyPaid,
        partiallyPaid: rentSnapshot.partiallyPaid,
        unpaid: rentSnapshot.unpaid,
        overdue: rentSnapshot.overdue,
      },

      waterBills: {
        fullyPaid: waterSnapshot.fullyPaid,
        partiallyPaid: waterSnapshot.partiallyPaid,
        unpaid: waterSnapshot.unpaid,
        overdue: waterSnapshot.overdue,
      },

      periodOutstanding:
        rent.outstanding + water.outstanding,

      totalOutstandingReceivables,
    })

  } catch (e) {
    if (e.message === 'INVALID_BILLING_PERIOD') {
      return res.status(400).json({
        error: 'Billing period must use YYYY-MM format',
      })
    }

    console.error('Dashboard summary error:', e)

    res.status(500).json({
      error: 'Unable to retrieve dashboard summary',
    })
  }
})

module.exports = router
