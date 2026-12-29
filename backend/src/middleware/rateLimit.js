const rateLimit = require('express-rate-limit')

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5,

  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message: 'Too many login attempts. Please try again later.'
  }
})

const financialLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 10,

  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message: 'Too many financial modification requests. Please try again later.'
  }
})

const auditReadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,

  message: {
    error: 'Too many audit log requests. Please try again later.',
  },

  standardHeaders: true,
  legacyHeaders: false,
})

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  loginLimiter,
  financialLimiter,
  auditReadLimiter,
  forgotPasswordLimiter,
  passwordResetLimiter
}