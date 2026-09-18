const { z } = require('zod')

const updateConfigSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1),

  value: z
    .string()
    .trim()
    .min(1)
})

const configKeySchema = z.object({
  key: z.string().min(1)
})

module.exports = {
  updateConfigSchema,
  configKeySchema
}