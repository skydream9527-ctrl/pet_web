const { verifyToken } = require('../utils/jwt');
const { error } = require('../utils/response');
const { logError } = require('../utils/logger');
const { User, Role } = require('../models');
const { getClient } = require('../config/redis');

// M4: 用户信息缓存 key（包含 roles）
const USER_AUTH_CACHE_KEY = (userId) => `user_auth:${userId}`;
const USER_AUTH_CACHE_TTL = 5 * 60; // 5 分钟

async function getCachedUserAuth(userId) {
  const redisClient = getClient();
  if (!redisClient) return null;
  try {
    const cached = await redisClient.get(USER_AUTH_CACHE_KEY(userId));
    if (cached) {
      return JSON.parse(cached);
    }
  } catch (e) {
    // Redis 异常时回退到 DB
  }
  return null;
}

async function setCachedUserAuth(userId, data) {
  const redisClient = getClient();
  if (!redisClient) return;
  try {
    await redisClient.set(USER_AUTH_CACHE_KEY(userId), JSON.stringify(data), {
      EX: USER_AUTH_CACHE_TTL,
    });
  } catch (e) {
    // ignore cache write failure
  }
}

// 主动失效用户缓存（logout、修改密码、修改角色时调用）
async function invalidateUserAuthCache(userId) {
  const redisClient = getClient();
  if (!redisClient) return;
  try {
    await redisClient.del(USER_AUTH_CACHE_KEY(userId));
  } catch (e) {
    // ignore
  }
}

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

      // M4: 优先从 Redis 缓存读取用户信息
      let cached = await getCachedUserAuth(decoded.userId);
      let user = null;
      if (cached) {
        // 缓存命中：仍需校验密码修改时间（cached.passwordChangedAt 可能比 token iat 新）
        if (cached.passwordChangedAt) {
          const tokenIat = decoded.iat || 0;
          const passwordChangedSeconds = Math.floor(new Date(cached.passwordChangedAt).getTime() / 1000);
          if (tokenIat < passwordChangedSeconds) {
            return error(res, 1006, '认证令牌已失效，请重新登录', 401);
          }
        }
        if (cached.status !== 1) {
          return error(res, 1005, '用户不存在或已被禁用', 401);
        }
        req.user = {
          id: cached.id,
          email: cached.email,
          nickname: cached.nickname,
          avatar: cached.avatar,
          roles: cached.roles || [],
        };
        return next();
      }

      // 缓存未命中：查 DB
      user = await User.findByPk(decoded.userId, {
        include: [{ model: Role }],
      });

      // H2: 密码修改后，旧 access token 立即失效
      if (user && user.passwordChangedAt) {
        const tokenIat = decoded.iat || 0;
        const passwordChangedSeconds = Math.floor(new Date(user.passwordChangedAt).getTime() / 1000);
        if (tokenIat < passwordChangedSeconds) {
          return error(res, 1006, '认证令牌已失效，请重新登录', 401);
        }
      }

      if (!user || user.status !== 1) {
        return error(res, 1005, '用户不存在或已被禁用', 401);
      }

      const roles = user.Roles ? user.Roles.map((r) => r.name) : [];

      req.user = {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        avatar: user.avatar,
        roles,
      };

      // 写入缓存
      await setCachedUserAuth(decoded.userId, {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        avatar: user.avatar,
        status: user.status,
        roles,
        passwordChangedAt: user.passwordChangedAt,
      });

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
module.exports.invalidateUserAuthCache = invalidateUserAuthCache;
module.exports.USER_AUTH_CACHE_KEY = USER_AUTH_CACHE_KEY;
