const prisma = require('../lib/prisma')

async function logAction({
  tx = prisma,
  userId = null,
  userEmail = null,
  action,
  entityType,
  entityId = null,
  details = null,
  ipAddress = null
}) {
  return tx.auditLog.create({
    data: {
      userId,
      userEmail,
      action,
      entityType,
      entityId: entityId != null ? String(entityId) : null,
      details,
      ipAddress
    }
  });
}

async function getAuditLogs({
  userId,
  action,
  entityType,
  entityId,
  startDate,
  endDate,
  page = 1,
  pageSize = 25
}) {
  const where = {}

  if (userId) {
    where.userId = userId
  }

  if (action) {
    where.action = action
  }

  if (entityType) {
    where.entityType = entityType
  }

  if (entityId) {
    where.entityId = entityId
  }

  if (startDate || endDate) {
    where.createdAt = {}

    if (startDate) {
      where.createdAt.gte = new Date(startDate)
    }

    if (endDate) {
      where.createdAt.lte = new Date(endDate)
    }
  }

  const skip = (page - 1) * pageSize

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,

      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },

      orderBy: {
        createdAt: 'desc'
      },

      skip,
      take: pageSize
    }),

    prisma.auditLog.count({
      where
    })
  ])

  return {
    data: logs,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize)
    }
  }
}

module.exports = {
  logAction,
  getAuditLogs
};