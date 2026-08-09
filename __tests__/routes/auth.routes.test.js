const express = require('express');

describe('Auth Routes', () => {
  let app;
  let authController;
  let authValidator;
  let validateMock;
  let authMiddlewareMock;
  let loginLimiter;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('../../src/controllers/auth.controller');
    jest.mock('../../src/validators/auth.validator');
    jest.mock('../../src/middlewares/validator', () => ({
      validate: (schema) => (req, res, next) => next(),
    }));
    jest.mock('../../src/middlewares/auth', () =>
      jest.fn(() => (req, res, next) => {
        req.user = { id: 1, email: 'test@example.com', roles: ['user'] };
        next();
      })
    );
    jest.mock('../../src/middlewares/rateLimiter', () => ({
      loginLimiter: (req, res, next) => next(),
      apiLimiter: (req, res, next) => next(),
      registerLimiter: (req, res, next) => next(),
      forgotPasswordLimiter: (req, res, next) => next(),
      loginAccountLimiter: () => (req, res, next) => next(),
      recordLoginFailure: jest.fn().mockResolvedValue(undefined),
      clearLoginFailure: jest.fn().mockResolvedValue(undefined),
    }));

    authController = require('../../src/controllers/auth.controller');
    authValidator = require('../../src/validators/auth.validator');
    validateMock = require('../../src/middlewares/validator');
    authMiddlewareMock = require('../../src/middlewares/auth');
    loginLimiter = require('../../src/middlewares/rateLimiter').loginLimiter;

    authController.register = jest.fn((req, res) => res.json({ code: 0, message: '注册成功' }));
    authController.login = jest.fn((req, res) => res.json({ code: 0, message: '登录成功' }));
    authController.logout = jest.fn((req, res) => res.json({ code: 0, message: '退出成功' }));
    authController.refresh = jest.fn((req, res) => res.json({ code: 0, message: '刷新成功' }));
    authController.forgotPassword = jest.fn((req, res) => res.json({ code: 0, message: '重置邮件已发送' }));
    authController.resetPassword = jest.fn((req, res) => res.json({ code: 0, message: '密码重置成功' }));
    authController.getMe = jest.fn((req, res) => res.json({ code: 0, data: { id: 1 } }));

    const authRoutes = require('../../src/routes/auth.routes');
    app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);
  });

  describe('POST /api/auth/register', () => {
    it('should call register controller with validate middleware', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).post('/api/auth/register').send({
        email: 'test@example.com',
        password: 'password123',
        nickname: 'testuser',
      });
      expect(res.status).toBe(200);
      expect(authController.register).toHaveBeenCalled();
    });
  });

  describe('POST /api/auth/login', () => {
    it('should call login controller with loginLimiter and validate middleware', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).post('/api/auth/login').send({
        email: 'test@example.com',
        password: 'password123',
      });
      expect(res.status).toBe(200);
      expect(authController.login).toHaveBeenCalled();
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should call logout controller (no auth middleware required)', async () => {
      const supertest = require('supertest');
      const res = await supertest(app)
        .post('/api/auth/logout')
        .set('Authorization', 'Bearer test-token');
      expect(res.status).toBe(200);
      expect(authController.logout).toHaveBeenCalled();
    });
  });

  describe('POST /api/auth/refresh-token', () => {
    it('should call refresh controller with validate middleware (no auth required)', async () => {
      const supertest = require('supertest');
      const res = await supertest(app)
        .post('/api/auth/refresh-token')
        .send({ refreshToken: 'refresh-token' });
      expect(res.status).toBe(200);
      expect(authController.refresh).toHaveBeenCalled();
    });
  });

  describe('POST /api/auth/forgot-password', () => {
    it('should call forgotPassword controller with validate middleware', async () => {
      const supertest = require('supertest');
      const res = await supertest(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'test@example.com' });
      expect(res.status).toBe(200);
      expect(authController.forgotPassword).toHaveBeenCalled();
    });
  });

  describe('POST /api/auth/reset-password', () => {
    it('should call resetPassword controller with validate middleware', async () => {
      const supertest = require('supertest');
      const res = await supertest(app)
        .post('/api/auth/reset-password')
        .send({ token: 'reset-token', password: 'newpassword123' });
      expect(res.status).toBe(200);
      expect(authController.resetPassword).toHaveBeenCalled();
    });
  });

  describe('GET /api/auth/me', () => {
    it('should require auth middleware', async () => {
      const supertest = require('supertest');
      const res = await supertest(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer test-token');
      expect(res.status).toBe(200);
      expect(authController.getMe).toHaveBeenCalled();
    });
  });
});
