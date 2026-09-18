const { z } = require('zod')

const createWaterBillSchema = z.object({
  unitId: z.number().int().positive(),

  currentReading: z
    .number()
    .min(0),

  dueDate: z
    .string()
    .datetime(),

  billingCycle: z
    .string()
    .min(1)
})

const waterBillIdParamSchema = z.object({
  id: z
    .coerce
    .number()
    .int()
    .positive()
})

const waterBillQuerySchema = z.object({
  tenantId: z
    .coerce
    .number()
    .int()
    .positive()
    .optional(),

  unitId: z
    .coerce
    .number()
    .int()
    .positive()
    .optional(),

  billingCycle: z
    .string()
    .trim()
    .optional(),

  status: z
    .enum([
      'unpaid',
      'partially_paid',
      'paid',
      'overdue',
      'voided'
    ])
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
    .default(20)
})

const voidBillSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Void reason is required')
    .max(500)
})

module.exports = {
  createWaterBillSchema,
  waterBillIdParamSchema,
  waterBillQuerySchema,
  voidBillSchema
}