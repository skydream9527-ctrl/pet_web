const dotenv = require('dotenv');

dotenv.config();

const env = process.env.NODE_ENV || 'development';
const isProduction = env === 'production';

// 安全：生产环境必须显式配置 JWT_SECRET
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret && isProduction) {
  throw new Error('JWT_SECRET must be set in production environment');
}
const effectiveJwtSecret = jwtSecret || (isProduction ? null : 'dev-insecure-secret');

const config = {
  env,
  port: parseInt(process.env.PORT, 10) || 3000,
  jwt: {
    secret: effectiveJwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  corsOrigins: process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((s) => s.trim())
    : ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5500'],
  isProduction,
};

module.exports = config;
