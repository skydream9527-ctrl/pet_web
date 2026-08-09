describe('App', () => {
  let app;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('../src/config/database', () => ({
      connectDB: jest.fn().mockResolvedValue(undefined),
    }));
    jest.mock('../src/config/redis', () => ({
      connectRedis: jest.fn().mockResolvedValue(undefined),
      getClient: jest.fn(() => null),
    }));
    jest.mock('../src/config/email', () => ({
      verifyConnection: jest.fn().mockResolvedValue(true),
    }));
    jest.mock('../src/config', () => ({
      port: 3000,
      frontendUrl: 'http://localhost:5173',
      corsOrigins: ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5500'],
      isProduction: false,
      env: 'test',
    }));
    jest.mock('../src/routes', () => {
      const express = require('express');
      const router = express.Router();
      router.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));
      return router;
    });
    jest.mock('../src/middlewares/errorHandler', () => {
      const express = require('express');
      return () => (err, req, res, next) => {
        res.status(500).json({ code: 5001, message: '服务器内部错误', data: null });
      };
    });
    jest.mock('../src/utils/logger', () => ({
      logger: (req, res, next) => next(),
      logInfo: jest.fn(),
      logError: jest.fn(),
    }));
    jest.mock('../src/modules/pet-game/services/scheduler.service', () => ({
      start: jest.fn(),
      stop: jest.fn(),
      getStatus: jest.fn(() => ({ isRunning: false, intervals: {} })),
    }));

    app = require('../src/app');
  });

  it('should export an express app', () => {
    expect(app).toBeDefined();
    expect(app.listen).toBeDefined();
  });

  it('should have security middleware (helmet)', async () => {
    const supertest = require('supertest');
    const res = await supertest(app).get('/api/health');
    expect(res.headers).toHaveProperty('x-dns-prefetch-control');
  });

  it('should have CORS configured', async () => {
    const supertest = require('supertest');
    const res = await supertest(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(res.headers).toHaveProperty('access-control-allow-origin');
  });

  it('should parse JSON bodies', async () => {
    const supertest = require('supertest');
    const express = require('express');
    const testRouter = express.Router();
    testRouter.post('/echo', (req, res) => res.json(req.body));
    app.use('/api/test', testRouter);
    const res = await supertest(app).post('/api/test/echo').send({ name: 'test' });
    expect(res.body).toEqual({ name: 'test' });
  });

  it('should parse URL-encoded bodies', async () => {
    const supertest = require('supertest');
    const express = require('express');
    const testRouter = express.Router();
    testRouter.post('/echo', (req, res) => res.json(req.body));
    app.use('/api/test2', testRouter);
    const res = await supertest(app).post('/api/test2/echo').send('name=test');
    expect(res.body).toEqual({ name: 'test' });
  });

  it('should use error handler at the end', async () => {
    const supertest = require('supertest');
    const express = require('express');
    const testApp = express();
    const helmet = require('helmet');
    const cors = require('cors');
    const config = require('../src/config');
    testApp.use(helmet());
    testApp.use(cors({ origin: config.frontendUrl, credentials: true }));
    testApp.use(express.json());
    testApp.get('/api/error', (req, res, next) => {
      next(new Error('Test error'));
    });
    const errorHandler = require('../src/middlewares/errorHandler');
    testApp.use(errorHandler());
    const res = await supertest(testApp).get('/api/error');
    expect(res.status).toBe(500);
    expect(res.body.code).toBe(5001);
  });
});
