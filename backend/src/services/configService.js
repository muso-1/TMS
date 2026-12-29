const prisma = require('../lib/prisma')

const { 
  isSupportedConfigKey,
  getConfigDefinition
 } = require('../utils/configKeys')

async function get(key, db = prisma) {

  const definition =
    getConfigDefinition(key)

  if (!definition) {
    throw new Error(
      `Unsupported system configuration key: ${key}`
    )
  }
  
  const config = await db.systemConfig.findUnique({
    where: { key }
  })

  if (!config) {
    throw new Error(
      `System configuration '${key}' not found`
    )
  }

  return config.value
}

async function set(key, value, updatedBy = null, db = prisma) {
  const definition =
    getConfigDefinition(key)

  if (!definition) {
    throw new Error(
      `Unsupported system configuration key: ${key}`
    )
  }

  const validationError =
    definition.validate(value)

  if (validationError) {
    throw new Error(validationError)
  }
  
  return db.systemConfig.upsert({
    where: { key },

    update: {
      value: String(value),
      updatedBy
    },

    create: {
      key,
      value: String(value),
      updatedBy
    }
  })
}

async function getAll(db = prisma) {
  return db.systemConfig.findMany({
    orderBy: {
      key: 'asc'
    }
  })
}

module.exports = {
  get,
  set,
  getAll
}