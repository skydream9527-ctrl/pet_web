const rateLimit = require('express-rate-limit');

const limiterResponse = {
  code: 1008,
  message: '请求过于频繁，请稍后再试',
  data: null,
};

const loginLimiter = rateLimit({
  windowMs: 60000,
  max: 5,
  handler: (req, res) => {
    return res.status(429).json(limiterResponse);
  },
});

const apiLimiter = rateLimit({
  windowMs: 60000,
  max: 100,
  handler: (req, res) => {
    return res.status(429).json(limiterResponse);
  },
});

// 注册接口限流：每 IP 每小时最多 5 次注册
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  handler: (req, res) => {
    return res.status(429).json(limiterResponse);
  },
});

// 忘记密码接口限流：每 IP 每小时最多 3 次，防止邮件轰炸
const forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  handler: (req, res) => {
    return res.status(429).json(limiterResponse);
  },
});

// 登录账号维度限流器工厂：按 email 维度计数
// 5 次失败后锁定 15min
function loginAccountLimiter() {
  return async (req, res, next) => {
    const { getClient } = require('../config/redis');
    const { email } = req.body || {};
    if (!email) return next();

    const redisClient = getClient();
    if (!redisClient) return next();

    const key = `login_fail:${email.toLowerCase()}`;
    try {
      const count = await redisClient.get(key);
      const fails = parseInt(count || '0', 10);
      if (fails >= 5) {
        const ttl = await redisClient.ttl(key);
        const minutes = ttl > 0 ? Math.ceil(ttl / 60) : 15;
        return res.status(429).json({
          code: 1009,
          message: `账号已被临时锁定，请 ${minutes} 分钟后重试`,
          data: null,
        });
      }
    } catch (e) {
      // Redis 异常不阻断登录流程
    }
    next();
  };
}

// 登录失败时调用：增加失败计数
async function recordLoginFailure(email) {
  const { getClient } = require('../config/redis');
  const redisClient = getClient();
  if (!redisClient || !email) return;
  const key = `login_fail:${email.toLowerCase()}`;
  try {
    const count = await redisClient.incr(key);
    if (count === 1) {
      // 第一次失败设置 15 分钟 TTL
      await redisClient.expire(key, 15 * 60);
    }
  } catch (e) {
    // ignore
  }
}

// 登录成功时调用：清空失败计数
async function clearLoginFailure(email) {
  const { getClient } = require('../config/redis');
  const redisClient = getClient();
  if (!redisClient || !email) return;
  const key = `login_fail:${email.toLowerCase()}`;
  try {
    await redisClient.del(key);
  } catch (e) {
    // ignore
  }
}

module.exports = {
  loginLimiter,
  apiLimiter,
  registerLimiter,
  forgotPasswordLimiter,
  loginAccountLimiter,
  recordLoginFailure,
  clearLoginFailure,
};
