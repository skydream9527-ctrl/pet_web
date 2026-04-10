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

const app = express();

app.use(helmet());
app.use(cors({ origin: config.frontendUrl, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(logger);
app.use('/api', routes);
app.use(errorHandler());

const start = async () => {
  await connectDB();
  await connectRedis();
  await verifyConnection();
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${config.port}`);
    console.log(`Environment: ${config.env}`);
  });
};

if (require.main === module) {
  start();
}

module.exports = app;
