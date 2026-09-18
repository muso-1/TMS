const express = require('express')

const router = express.Router()

const { loginLimiter } = require('../middleware/rateLimit')

const { 
  login,
  refresh,
  logout
 } = require('./auth.controller')

const authenticate = require('../middleware/authenticate')

router.post('/login', loginLimiter, login)

router.post('/refresh', refresh)

router.post('/logout', logout)

router.get('/me', authenticate, (req, res) => {
  res.status(200).json({
    user: req.user
  })
})

module.exports = router