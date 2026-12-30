
const {
  PrismaClient,
  Prisma
} = require('@prisma/client')

const prisma = new PrismaClient()

const {
  applyAvailableCreditToBill
} = require('../payments/applyAvailableCredit')

const {
  syncWaterBillFinancials
} = require('../syncWaterBillFinancials')

const {
  getWaterRate,
  getActiveLeaseForUnit,
} = require('../../lib/water')

// ==================================================
// BILLING CYCLE UTILITIES
// ==================================================

function parseBillingCycle(value) {

  if (!value || typeof value !== 'string') {
    throw new Error('Invalid billing cycle')
  }

  const cycle = value.trim()

  // Supports YYYY-MM
  let match = cycle.match(/^(\d{4})-(\d{2})$/)

  if (match) {

    const year = Number(match[1])
    const month = Number(match[2])

    if (month < 1 || month > 12) {
      throw new Error(`Invalid billing cycle: ${value}`)
    }

    return year * 12 + month
  }

  // Supports Sep-2026, October-2026, etc.
  match = cycle.match(/^([a-zA-Z]+)-(\d{4})$/)

  if (match) {

    const months = [
      'jan', 'feb', 'mar', 'apr',
      'may', 'jun', 'jul', 'aug',
      'sep', 'oct', 'nov', 'dec'
    ]

    const monthIndex =
      months.indexOf(
        match[1].substring(0, 3).toLowerCase()
      )

    if (monthIndex === -1) {
      throw new Error(`Invalid billing cycle: ${value}`)
    }

    return Number(match[2]) * 12 + monthIndex + 1
  }

  throw new Error(`Unsupported billing cycle: ${value}`)
}


const waterBillingEngine = {

  // ==================================================
  // CREATE MANY BILLS
  // ==================================================

  async createMany(bills, tx) {

    if (!tx) {
      throw new Error(
        'Transaction client (tx) is required'
      )
    }

    const results = []

    for (const bill of bills) {

      const result =
        await this.createOne(bill, tx)

      results.push(result)
    }

    return results
  },


  // ==================================================
  // CREATE OR REPLACE ONE BILL
  // ==================================================

  async createOne(input, tx = prisma) {

    const {
      unitId,
      currentReading,
      dueDate,
      readingDate = new Date(),
      billingCycle
    } = input

    if (!unitId) {
      throw new Error('unitId is required')
    }

    if (
      currentReading == null ||
      !Number.isFinite(Number(currentReading)) ||
      Number(currentReading) < 0
    ) {
      throw new Error('Valid currentReading is required')
    }

    if (!dueDate || isNaN(new Date(dueDate).getTime())) {
      throw new Error('Valid dueDate is required')
    }

    if (!billingCycle) {
      throw new Error('Billing cycle is required')
    }

    const cycleKey = billingCycle.trim()

    const cycleNumber =
      parseBillingCycle(cycleKey)

    const reading =
      Number(currentReading)

    // ==============================================
    // 1. CHECK EXISTING BILL
    // ==============================================

    const existing =
      await tx.waterBill.findUnique({
        where: {
          unitId_billingCycle: {
            unitId,
            billingCycle: cycleKey
          }
        },

        include: {
          tenant: true,
          unit: true
        }
      })

    // Active bill means this cycle has already
    // been billed. Do not create another one.

    if (existing && !existing.isVoided) {

      return {
        bill: existing,
        created: false,
        replaced: false
      }
    }

    // ==============================================
    // 2. VALIDATE REPLACEMENT
    // ==============================================

    let previousBillSnapshot = null

    if (existing && existing.isVoided) {

      // Preserve original information for audit.

      previousBillSnapshot = {

        billId: existing.id,

        tenantId: existing.tenantId,

        previousReading:
          existing.previousReading,

        currentReading:
          existing.currentReading,

        unitsUsed:
          existing.unitsUsed,

        ratePerUnit:
          existing.ratePerUnit,

        amount:
          existing.amount,

        voidedAt:
          existing.voidedAt,

        voidReason:
          existing.voidReason,

      }

      // A voided bill must not have active allocations.

      const activeAllocations =
        await tx.paymentAllocation.count({
          where: {
            waterBillId: existing.id,
            billType: 'water',
            isReversed: false
          }
        })

      if (activeAllocations > 0) {

        throw new Error(
          'Cannot replace voided water bill: active payment allocations still exist.'
        )
      }
    }

    // ==============================================
    // 3. GET ACTIVE LEASE
    // ==============================================

    const lease =
      await getActiveLeaseForUnit(
        unitId,
        tx
      )

    if (!lease) {

      throw new Error(
        `No active lease found for unit ${unitId}`
      )
    }

    // ==============================================
    // 4. GET PREVIOUS VALID READING
    // ==============================================

    const previousReading =
      await this._getPreviousReading(
        unitId,
        cycleNumber,
        tx
      )

    const unitsUsed =
      reading - previousReading

    if (unitsUsed < 0) {

      throw new Error(
        `Current reading (${reading}) cannot be less than previous reading (${previousReading})`
      )
    }

    // ==============================================
    // 5. CALCULATE BILL
    // ==============================================

    const ratePerUnit =
      await getWaterRate(tx)

    const amount =
      unitsUsed * ratePerUnit

    // ==============================================
    // 6. CREATE OR RESTORE METER READING
    // ==============================================

    let meterReading

    if (existing?.meterReadingId) {

      // Reuse the meter reading associated
      // with the voided bill.

      meterReading =
        await tx.waterMeterReading.update({
          where: {
            id: existing.meterReadingId
          },

          data: {

            reading,

            readingDate,

            isVoided: false,

            voidedAt: null,

            voidReason: null,

          }
        })

    } else {

      // Check whether a reading already exists
      // for this unit and billing cycle.

      const existingReading =
        await tx.waterMeterReading.findUnique({
          where: {
            unitId_billingCycle: {
              unitId,
              billingCycle: cycleKey
            }
          }
        })

      if (existingReading) {

        const linkedActiveBill =
          await tx.waterBill.findFirst({
            where: {
              meterReadingId: existingReading.id,
              isVoided: false
            }
          })

        if (linkedActiveBill) {

          throw new Error(
            'Meter reading is already associated with another active water bill.'
          )
        }

        meterReading =
          await tx.waterMeterReading.update({
            where: {
              id: existingReading.id
            },

            data: {
              reading,
              readingDate,
              isVoided: false,
              voidedAt: null,
              voidReason: null
            }
          })

      } else {

        meterReading =
          await tx.waterMeterReading.create({
            data: {
              unitId,
              billingCycle: cycleKey,
              reading,
              readingDate
            }
          })
      }
    }

    // ==============================================
    // 7. CREATE OR REACTIVATE BILL
    // ==============================================

    let bill
    let replaced = false

    if (existing && existing.isVoided) {

      // Restore the original bill record.
      // Do not create another record because
      // unitId + billingCycle is unique.

      bill =
        await tx.waterBill.update({
          where: {
            id: existing.id
          },

          data: {

            tenantId:
              lease.tenantId,

            meterReadingId:
              meterReading.id,

            previousReading,

            currentReading:
              reading,

            unitsUsed,

            ratePerUnit,

            amount,

            dueDate:
              new Date(dueDate),

            isVoided: false,

            voidedAt: null,

            voidReason: null,

          }
        })

      replaced = true

    } else {

      // First-time bill creation.

      bill =
        await tx.waterBill.create({
          data: {

            tenantId:
              lease.tenantId,

            unitId,

            meterReadingId:
              meterReading.id,

            billingCycle:
              cycleKey,

            previousReading,

            currentReading:
              reading,

            unitsUsed,

            ratePerUnit,

            amount,

            outstandingAmount:
              amount,

            dueDate:
              new Date(dueDate)

          }
        })
    }

    // ==============================================
    // 8. APPLY AVAILABLE TENANT CREDIT
    // ==============================================

    await applyAvailableCreditToBill({

      tx,

      tenantId:
        lease.tenantId,

      billType:
        'water',

      billId:
        bill.id,

      billAmount:
        amount

    })

    // ==============================================
    // 9. RESYNC BILL FINANCIAL SNAPSHOTS
    // ==============================================

    await syncWaterBillFinancials(
      tx,
      bill.id
    )

    // ==============================================
    // 10. RETURN FRESH BILL
    // ==============================================

    const freshBill =
      await tx.waterBill.findUnique({
        where: {
          id: bill.id
        },

        include: {
          tenant: true,
          unit: true
        }
      })

    return {

      bill: freshBill,

      created: true,

      replaced,

      previousBillSnapshot

    }
  },


  // ==================================================
  // GET PREVIOUS VALID READING
  // ==================================================

  async _getPreviousReading(
    unitId,
    currentCycleNumber,
    tx
  ) {

    // Avoid lexicographical sorting of values
    // such as Sep-2026 and Oct-2026.

    const readings =
      await tx.waterMeterReading.findMany({

        where: {
          unitId,
          isVoided: false
        },

        select: {
          reading: true,
          billingCycle: true
        }

      })

    const previousReadings =
      readings
        .map(item => ({
          ...item,
          cycleNumber:
            parseBillingCycle(item.billingCycle)
        }))
        .filter(
          item =>
            item.cycleNumber < currentCycleNumber
        )
        .sort(
          (a, b) =>
            b.cycleNumber - a.cycleNumber
        )

    return previousReadings[0]?.reading ?? 0
  }

}

module.exports = waterBillingEngine
