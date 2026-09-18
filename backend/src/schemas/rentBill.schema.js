const { z } = require('zod')

const createRentBillSchema = z.object({
  leaseId: z
    .number()
    .int()
    .positive(),

  dueDate: z
    .string()
    .datetime()
})

const rentBillIdParamSchema = z.object({
  id: z
    .coerce
    .number()
    .int()
    .positive()
})

const voidBillSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Void reason is required')
    .max(500)
})

module.exports = {
  createRentBillSchema,
  rentBillIdParamSchema,
  voidBillSchema
}