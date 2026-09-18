const express = require('express')

const router =
  express.Router()

const authenticate =
  require('../middleware/authenticate')

const { requirePermission } =
  require('../middleware/permissions')

const {
  getPaymentPolicy,
  updatePaymentPolicy
} = require('../services/paymentPolicyService')

router.get(
  '/',
  authenticate,
  requirePermission(
    'VIEW_PAYMENT_POLICY'
  ),
  async (req, res, next) => {

    try {

      const policy =
        await getPaymentPolicy()

      res.json(policy)

    } catch (error) {
      next(error)
    }
  }
)

router.put(
  '/',
  authenticate,
  requirePermission(
    'MANAGE_PAYMENT_POLICY'
  ),
  async (req, res, next) => {

    try {

      const policy =
        await updatePaymentPolicy({
          allocationMode:
            req.body.allocationMode,

          priorities:
            req.body.priorities,

          auditContext: {
            userId: req.user.id,
            userEmail: req.user.email,
            ipAddress: req.ip
          }
        })

      res.json(policy)

    } catch (error) {
      next(error)
    }
  }
)

module.exports = router