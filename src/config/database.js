const { Sequelize } = require('sequelize');
const config = require('./index');

// M1: 仅开发环境开启 SQL 日志，且过滤敏感字段防止密码 hash/email 进入日志
const sqlLogger = (msg) => {
  const sanitized = msg
    .replace(/password\s*=\s*'[^']*'/gi, "password='***'")
    .replace(/email\s*=\s*'[^']*'/gi, "email='***'");
  console.log(sanitized);
};

const sequelize = new Sequelize(
  process.env.DB_NAME || 'petshop',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '', // 生产环境必须通过 DB_PASSWORD 环境变量设置数据库密码
  {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    dialect: 'mysql',
    logging: config.env === 'development' ? sqlLogger : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connected successfully');
  } catch (error) {
    console.error('Database connection failed:', error.message);
    throw error;
  }
};

module.exports = { sequelize, connectDB };
