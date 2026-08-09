const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { logger } = require('./utils/logger');
const errorHandler = require('./middlewares/errorHandler');
const routes = require('./routes');
const { connectDB } = require('./config/database');
const { connectRedis } = require('./config/redis');
const { verifyConnection } = require('./config/email');
const config = require('./config');
const scheduler = require('./modules/pet-game/services/scheduler.service');

const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: config.isProduction ? {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  } : false,
}));
app.use(cors({
  origin(origin, callback) {
    // 允许无 origin 的请求（如 curl、同源请求、server-to-server）
    if (!origin || config.corsOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));
// M9: 限制请求体大小，防止过大 body 占用内存
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(logger);
app.use('/api', routes);

// Swagger 文档（仅非生产环境）
if (config.env !== 'production') {
  const swaggerUi = require('swagger-ui-express');
  const swaggerSpec = require('./docs/swagger');
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

app.use(errorHandler());

const start = async () => {
  await connectDB();
  await connectRedis();
  await verifyConnection();

  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${config.port}`);
    console.log(`Environment: ${config.env}`);
  });

  // 阶段 4：启动定时任务调度器（属性衰减/任务结算/心情惩罚）
  // 仅在非测试环境启动，避免影响单元测试
  if (config.env !== 'test') {
    scheduler.start();
  }

  // L6: 优雅关闭
  const gracefulShutdown = (signal) => {
    console.log(`\nReceived ${signal}, shutting down gracefully...`);
    // 停止定时任务
    scheduler.stop();
    server.close(async () => {
      console.log('HTTP server closed');
      try {
        const { sequelize } = require('./config/database');
        const { getClient } = require('./config/redis');
        await sequelize.close();
        const redisClient = getClient();
        if (redisClient) await redisClient.quit();
        console.log('All connections closed, exiting');
        process.exit(0);
      } catch (err) {
        console.error('Error during shutdown:', err.message);
        process.exit(1);
      }
    });

    // 10 秒后强制退出
    setTimeout(() => {
      console.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  return app;
};

// 兼容 `node src/index.js`（require.main 是 index.js）和 `node src/app.js` 两种启动方式
if (require.main === module || (require.main && require.main.filename.endsWith('index.js'))) {
  start();
}

app.start = start;
module.exports = app;
