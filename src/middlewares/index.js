const authMiddleware = require('./auth');
const { requirePermission, requireRole } = require('./permission');
const validate = require('./validator');
const { loginLimiter, apiLimiter } = require('./rateLimiter');
const errorHandler = require('./errorHandler');

module.exports = {
  authMiddleware,
  requirePermission,
  requireRole,
  validate,
  loginLimiter,
  apiLimiter,
  errorHandler,
};
