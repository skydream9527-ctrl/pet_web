const { verifyToken } = require('../utils/jwt');
const { error } = require('../utils/response');
const { logError } = require('../utils/logger');
const { User, Role } = require('../models');
const { getClient } = require('../config/redis');

function authMiddleware() {
  return async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return error(res, 1005, '未提供认证令牌', 401);
    }

    const token = authHeader.slice(7);

    try {
      const redisClient = getClient();
      if (redisClient) {
        const blacklisted = await redisClient.get(`blacklist:${token}`);
        if (blacklisted) {
          return error(res, 1005, '认证令牌已失效', 401);
        }
      }

      const decoded = verifyToken(token);

      const user = await User.findByPk(decoded.userId, {
        include: [{ model: Role }],
      });

      if (!user || user.status !== 1) {
        return error(res, 1005, '用户不存在或已被禁用', 401);
      }

      req.user = {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        avatar: user.avatar,
        roles: user.Roles.map((r) => r.name),
      };

      next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return error(res, 1006, '认证令牌已过期', 401);
      }
      logError(`Token verification failed: ${err.message}`);
      return error(res, 1005, '无效的认证令牌', 401);
    }
  };
}

module.exports = authMiddleware;
