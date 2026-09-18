const { z } = require('zod')

const createPaymentSchema = z.object({
  tenantId: z
    .number()
    .int()
    .positive(),

  amount: z
    .number()
    .positive(),

  paidAt: z
    .string()
    .datetime(),

  method: z
    .string()
    .min(1),

  reference: z
    .string()
    .min(1)
    .optional(),

  note: z
    .string()
    .min(1)
    .optional()
}).strict()

const paymentQuerySchema = z.object({
  tenantId: z
    .coerce
    .number()
    .int()
    .positive()
    .optional(),

  rentBillId: z
    .coerce
    .number()
    .int()
    .positive()
    .optional(),

  waterBillId: z
    .coerce
    .number()
    .int()
    .positive()
    .optional(),

  page: z
    .coerce
    .number()
    .int()
    .positive()
    .default(1),

  pageSize: z
    .coerce
    .number()
    .int()
    .positive()
    .max(100)
    .default(20),

  search: z
    .string()
    .trim()
    .optional(),

  includeReversed: z
    .enum(['true', 'false'])
    .transform(value => value === 'true')
    .default(false)
})

const reversePaymentSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Reversal reason is required')
    .max(500)
})

module.exports = {
  createPaymentSchema,
  paymentQuerySchema,
  reversePaymentSchema
}