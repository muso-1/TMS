const { z } = require('zod')

const createTenantSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1),

  email: z
    .string()
    .email()
    .optional(),
    
  phone: z
    .string()
    .trim()
    .min(7),

})

module.exports = {
  createTenantSchema
}