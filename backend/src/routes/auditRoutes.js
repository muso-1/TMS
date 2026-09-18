const express = require('express')

const router = express.Router()

const auditController = require('../controllers/auditController')

const authenticate = require('../middleware/authenticate')
const { requireRole } = require('../middleware/authorize')
const validate = require('../middleware/validate')
const { auditReadLimiter } = require('../middleware/rateLimit')

const {
  auditLogQuerySchema
} = require('../schemas/auditLog.schema')

router.get(
  '/audit-logs',
  auditReadLimiter,
  authenticate,
  requireRole('admin'),
  validate(auditLogQuerySchema, 'query'),
  auditController.getAuditLogs
)

module.exports = router