const express = require('express')

const router =
  express.Router()

const authenticate = require('../middleware/authenticate')

const { requirePermission }= require('../middleware/permissions')
  
const {
  getWaterServiceStatus,
  disconnectWaterService,
  reconnectWaterService
} = require('../services/water/waterService')

router.get(
  '/:unitId',
  authenticate,
  requirePermission(
    'VIEW_WATER_SERVICE'
  ),
  async (req, res, next) => {

    try {

      const result =
        await getWaterServiceStatus({
          unitId:
            Number(req.params.unitId)
        })

      res.json(result)

    } catch (error) {
      next(error)
    }
  }
)

router.post(
  '/:unitId/disconnect',
  authenticate,
  requirePermission(
    'MANAGE_WATER_SERVICE'
  ),
  async (req, res, next) => {

    try {

      const result =
        await disconnectWaterService({

          unitId:
            Number(req.params.unitId),

          reason:
            req.body.reason,

          auditContext: {
            userId:
              req.user.id,

            userEmail:
              req.user.email,

            ipAddress:
              req.ip
          }
        })

      res.json(result)

    } catch (error) {
      next(error)
    }
  }
)

router.post(
  '/:unitId/reconnect',
  authenticate,
  requirePermission(
    'MANAGE_WATER_SERVICE'
  ),
  async (req, res, next) => {

    try {

      const result =
        await reconnectWaterService({

          unitId:
            Number(req.params.unitId),

          reason:
            req.body.reason,

          auditContext: {
            userId:
              req.user.id,

            userEmail:
              req.user.email,

            ipAddress:
              req.ip
          }
        })

      res.json(result)

    } catch (error) {
      next(error)
    }
  }
)

module.exports = router