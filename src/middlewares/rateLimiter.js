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

module.exports = { loginLimiter, apiLimiter };
