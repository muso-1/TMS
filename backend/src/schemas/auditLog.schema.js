const { z } = require('zod')

const auditLogQuerySchema = z.object({
  userId: z.coerce.number().int().positive().optional(),

  action: z.string().trim().min(1).optional(),

  entityType: z.string().trim().min(1).optional(),

  entityId: z.coerce.number().int().positive().optional(),

  startDate: z.string().datetime().optional(),

  endDate: z.string().datetime().optional(),

  page: z.coerce.number().int().positive().default(1),

  pageSize: z.coerce.number().int().positive().max(100).default(25)
})
.refine(
  data => {
    if (!data.startDate || !data.endDate) {
      return true
    }

    return new Date(data.startDate) <= new Date(data.endDate)
  },
  {
    message: 'startDate must be before endDate',
    path: ['startDate']
  }
)

module.exports = {
  auditLogQuerySchema
}