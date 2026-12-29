const prisma = require('../lib/prisma')

async function generateTenantPaymentReference(tx = prisma) {

  const result = await tx.$queryRaw`
    SELECT nextval('tenant_payment_reference_seq') AS sequence
  `

  const sequence =
    Number(result[0].sequence)

  return `TMS-${String(sequence).padStart(6, '0')}`
}


async function createTenant({
  name,
  email,
  phone
}) {

  return prisma.$transaction(async (tx) => {

    const paymentReference =
      await generateTenantPaymentReference(tx)

    const tenant =
      await tx.tenant.create({
        data: {
          name,
          email,
          phone,
          paymentReference
        }
      })

    return tenant
  })
}


module.exports = {
  generateTenantPaymentReference,
  createTenant
}