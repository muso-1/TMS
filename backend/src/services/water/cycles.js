const {
  PrismaClient,
  Prisma
} = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  const cycles = await prisma.waterBill.findMany({
    distinct: ['billingCycle'],
    select: {
      billingCycle: true,
    },
    orderBy: {
      billingCycle: 'asc',
    },
  })

  console.log(cycles)
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })