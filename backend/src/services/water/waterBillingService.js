
const {
  PrismaClient
} = require('@prisma/client')

const prisma = new PrismaClient()

const waterBillingEngine =
  require('./waterBillingEngine')

const {
  logAction
} = require('../auditService')

const AUDIT_ACTIONS =
  require('../../utils/auditActions')

const AUDIT_ENTITIES =
  require('../../utils/auditEntities')


const waterBillingService = {

  // ==================================================
  // CREATE WATER BILLS
  // ==================================================

  async createWaterBills({
    billsData,
    userId,
    userEmail,
    ipAddress
  }) {

    return prisma.$transaction(
      async (tx) => {

        // ==========================================
        // 1. CREATE OR REPLACE WATER BILLS
        // ==========================================

        const result =
          await waterBillingEngine.createMany(
            billsData,
            tx
          )

        // ==========================================
        // 2. IDENTIFY REPLACEMENTS
        // ==========================================

        const replacements =
          result.filter(
            item => item.replaced === true
          )

        // ==========================================
        // 3. GET CREATED AND REPLACED BILLS
        // ==========================================

        const newBills =
          result
            .filter(
              item => item.created === true
            )
            .map(
              item => item.bill
            )

        // ==========================================
        // 4. SEPARATE FIRST-TIME CREATIONS
        // ==========================================

        const firstTimeBills =
          result
            .filter(
              item =>
                item.created === true &&
                item.replaced !== true
            )
            .map(
              item => item.bill
            )

        // ==========================================
        // 5. AUDIT FIRST-TIME CREATIONS
        // ==========================================

        if (firstTimeBills.length) {

          const isBulk =
            firstTimeBills.length > 1

          await logAction({

            tx,

            userId,

            userEmail,

            action: isBulk
              ? AUDIT_ACTIONS.CREATE_WATER_BILLS
              : AUDIT_ACTIONS.CREATE_WATER_BILL,

            entityType:
              AUDIT_ENTITIES.WATER_BILL,

            entityId: isBulk
              ? null
              : firstTimeBills[0].id,

            ipAddress,

            details: {

              operation:
                isBulk
                  ? 'BULK_WATER_BILL_CREATION'
                  : 'WATER_BILL_CREATION',

              billCount:
                firstTimeBills.length,

              billIds:
                firstTimeBills.map(
                  bill => bill.id
                ),

              billingCycles:
                [
                  ...new Set(
                    firstTimeBills.map(
                      bill => bill.billingCycle
                    )
                  )
                ],

              tenantIds:
                firstTimeBills.map(
                  bill => bill.tenantId
                ),

              unitIds:
                firstTimeBills.map(
                  bill => bill.unitId
                )

            }
          })
        }

        // ==========================================
        // 6. AUDIT REPLACEMENTS
        // ==========================================

        if (replacements.length) {

          const isBulkReplacement =
            replacements.length > 1

          await logAction({

            tx,

            userId,

            userEmail,

            action: isBulkReplacement
              ? AUDIT_ACTIONS.CREATE_WATER_BILLS
              : AUDIT_ACTIONS.CREATE_WATER_BILL,

            entityType:
              AUDIT_ENTITIES.WATER_BILL,

            entityId: isBulkReplacement
              ? null
              : replacements[0].bill.id,

            ipAddress,

            details: {

              operation:
                isBulkReplacement
                  ? 'BULK_WATER_BILL_REPLACEMENT'
                  : 'WATER_BILL_REPLACEMENT',

              replacementCount:
                replacements.length,

              replacements:
                replacements.map(item => ({

                  billId:
                    item.bill.id,

                  tenantId:
                    item.bill.tenantId,

                  unitId:
                    item.bill.unitId,

                  billingCycle:
                    item.bill.billingCycle,

                  previousBill:
                    item.previousBillSnapshot,

                  replacementBill: {

                    previousReading:
                      item.bill.previousReading,

                    currentReading:
                      item.bill.currentReading,

                    unitsUsed:
                      item.bill.unitsUsed,

                    ratePerUnit:
                      item.bill.ratePerUnit,

                    amount:
                      item.bill.amount

                  }

                }))

            }
          })
        }

        // ==========================================
        // 7. RETURN RESULT
        // ==========================================

        return {

          result,

          newBills,

          firstTimeBills,

          replacements

        }

      }
    )
  }
}


module.exports =
  waterBillingService
