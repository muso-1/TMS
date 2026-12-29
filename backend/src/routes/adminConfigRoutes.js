const express = require('express')

const router = express.Router()

const prisma = require('../lib/prisma')

const authenticate = require('../middleware/authenticate')
const { requirePermission } = require('../middleware/permissions')

const configService = require('../services/configService')

const { logAction } = require('../services/auditService')
const AUDIT_ACTIONS = require('../utils/auditActions')

const validate = require('../middleware/validate')
const { configKeySchema } = require('../schemas/config.schema')

// ======================================================
// GET ALL CONFIGURATION
// ======================================================

router.get(
  '/',
  authenticate,
  requirePermission('VIEW_SYSTEM_CONFIG'),
  async (req, res) => {
    try {
      const configs = await configService.getAll()

      res.json(configs)

    } catch (error) {
      console.error(error)

      res.status(500).json({
        error: 'Failed to retrieve system configuration'
      })
    }
  }
)


// ======================================================
// GET CONFIGURATION BY KEY
// ======================================================

router.get(
  '/:key',
  authenticate,
  requirePermission('VIEW_SYSTEM_CONFIG'),
  async (req, res) => {
    try {
      const value = await configService.get(req.params.key)

      res.json({
        key: req.params.key,
        value
      })

    } catch (error) {
      console.error(error)

      res.status(404).json({
        error: error.message
      })
    }
  }
)


// ======================================================
// CREATE / UPDATE CONFIGURATION
// ======================================================

router.patch(
  '/:key',
  authenticate,
  requirePermission('MANAGE_SYSTEM_CONFIG'),
  validate(configKeySchema, 'params'),
  async (req, res) => {
    try {
      const { value } = req.body
      const key = req.params.key

      if (value === undefined) {
        return res.status(400).json({
          error: 'Configuration value is required'
        })
      }

      const config = await prisma.$transaction(async (tx) => {

        // Read existing value before updating
        const existingConfig = await tx.systemConfig.findUnique({
          where: { key }
        })

        // Update or create configuration
        const updatedConfig = await configService.set(
          key,
          value,
          req.user.id,
          tx
        )

        // Audit the change
        await logAction({
          tx,
          userId: req.user.id,
          userEmail: req.user.email,
          action: AUDIT_ACTIONS.UPDATE_SETTINGS,
          entityType: 'SystemConfig',
          entityId: updatedConfig.id,
          ipAddress: req.ip,
          details: {
            key,
            oldValue: existingConfig?.value ?? null,
            newValue: String(value)
          }
        })

        return updatedConfig
      })

      res.json(config)

    } catch (error) {
      console.error(error)

      res.status(500).json({
        error: 'Failed to update system configuration'
      })
    }
  }
)

module.exports = router