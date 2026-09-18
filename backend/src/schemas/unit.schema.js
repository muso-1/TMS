const { z } = require('zod')

const createUnitSchema = z.object({
  unitNumber: z
    .string()
    .trim()
    .min(1, 'Unit number is required'),

  status: z
    .string()
    .trim()
    .min(1)
    .optional(),

  tenantId: z
    .number()
    .int()
    .positive()
    .nullable()
    .optional()
})

const updateUnitSchema = z.object({
  unitNumber: z
    .string()
    .trim()
    .min(1)
    .optional(),

  status: z
    .string()
    .trim()
    .min(1)
    .optional(),

  tenantId: z
    .number()
    .int()
    .positive()
    .nullable()
    .optional()
})

module.exports = {
  createUnitSchema,
  updateUnitSchema
}