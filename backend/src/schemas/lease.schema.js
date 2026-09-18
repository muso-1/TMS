const { z } = require('zod')


// ============================================================
// CREATE LEASE
// ============================================================

const createLeaseSchema = z.object({
  tenantId: z
    .number()
    .int()
    .positive(),

  unitId: z
    .number()
    .int()
    .positive(),

  startDate: z
    .coerce
    .date(),

  endDate: z
    .coerce
    .date()
    .nullable()
    .optional(),

  monthlyRent: z
    .number()
    .positive()
}).strict().superRefine((data, ctx) => {

  if (
    data.endDate &&
    data.endDate < data.startDate
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endDate'],
      message: 'End date cannot be before start date'
    })
  }
})


// ============================================================
// UPDATE LEASE
// ============================================================

const updateLeaseSchema = z.object({
  startDate: z
    .coerce
    .date()
    .optional(),

  endDate: z
    .coerce
    .date()
    .nullable()
    .optional(),

  monthlyRent: z
    .number()
    .positive()
    .optional(),

  unitId: z
    .number()
    .int()
    .positive()
    .optional()
}).strict()


// ============================================================
// TERMINATE LEASE
// ============================================================

const terminateLeaseSchema = z.object({}).strict()


module.exports = {
  createLeaseSchema,
  updateLeaseSchema,
  terminateLeaseSchema
}