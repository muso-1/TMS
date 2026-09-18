const auditService = require('../services/auditService')

async function getAuditLogs(req, res, next) {
  try {
    const result = await auditService.getAuditLogs(req.validated.query)

    res.status(200).json(result)
  } catch (error) {
    next(error)
  }
}

module.exports = {
  getAuditLogs
}