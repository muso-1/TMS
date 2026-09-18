const {
  PrismaClient
} = require('@prisma/client')

const prisma = new PrismaClient()

const waterBillingEngine = require('./waterBillingEngine')

const { logAction } = require('../auditService')
const AUDIT_ACTIONS = require('../../utils/auditActions')
const AUDIT_ENTITIES = require('../../utils/auditEntities')


const waterBillingService = {

  async createWaterBills({
    billsData,
    userId,
    userEmail,
    ipAddress
  }) {

    return prisma.$transaction(
      async (tx) => {

        // ==========================================
        // CREATE WATER BILLS
        // ==========================================

        const result =
          await waterBillingEngine.createMany(
            billsData,
            tx
          )

        // ==========================================
        // GET NEW BILLS ONLY
        // ==========================================

        const newBills =
          result
            .filter(
              item => item.created
            )
            .map(
              item => item.bill
            )

        // ==========================================
        // AUDIT
        // ==========================================

        if (newBills.length) {

          const isBulk =
            newBills.length > 1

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
              : newBills[0].id,

            ipAddress,

            details: isBulk
              ? {
                  billingCycle:
                    newBills[0].billingCycle,

                  billCount:
                    newBills.length,

                  billIds:
                    newBills.map(
                      bill => bill.id
                    ),

                  tenantIds:
                    newBills.map(
                      bill => bill.tenantId
                    ),

                  unitIds:
                    newBills.map(
                      bill => bill.unitId
                    )
                }

              : {
                  tenantId:
                    newBills[0].tenantId,

                  unitId:
                    newBills[0].unitId,

                  billingCycle:
                    newBills[0].billingCycle
                }
          })
        }

        // ==========================================
        // RETURN RESULT
        // ==========================================

        return {
          result,
          newBills
        }
      }
    )
  }
}


module.exports =
  waterBillingService