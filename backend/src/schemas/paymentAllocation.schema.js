const { z } = require('zod')

const createPaymentAllocationSchema = z
  .object({
    paymentId: z
      .number()
      .int()
      .positive(),

    billType: z
      .enum(['rent', 'water', 'deposit']),

    rentBillId: z
      .number()
      .int()
      .positive()
      .nullable()
      .optional(),

    waterBillId: z
      .number()
      .int()
      .positive()
      .nullable()
      .optional(),

    amount: z
      .number()
      .positive(),

    allocationSource: z
      .enum([
        'automatic',
        'manual',
        'override',
        'credit'
      ])
      .optional()
  })
  .superRefine((data, ctx) => {

    if (data.billType === 'rent') {
      if (!data.rentBillId) {
        ctx.addIssue({
          code: 'custom',
          path: ['rentBillId'],
          message: 'rentBillId is required for rent allocations'
        })
      }

      if (data.waterBillId != null) {
        ctx.addIssue({
          code: 'custom',
          path: ['waterBillId'],
          message: 'waterBillId must not be provided for rent allocations'
        })
      }
    }

    if (data.billType === 'water') {
      if (!data.waterBillId) {
        ctx.addIssue({
          code: 'custom',
          path: ['waterBillId'],
          message: 'waterBillId is required for water allocations'
        })
      }

      if (data.rentBillId != null) {
        ctx.addIssue({
          code: 'custom',
          path: ['rentBillId'],
          message: 'rentBillId must not be provided for water allocations'
        })
      }
    }

    if (data.billType === 'deposit') {
      if (data.rentBillId != null || data.waterBillId != null) {
        ctx.addIssue({
          code: 'custom',
          path: ['billType'],
          message: 'Deposit allocations cannot reference rent or water bills'
        })
      }
    }
  })

module.exports = {
  createPaymentAllocationSchema
}