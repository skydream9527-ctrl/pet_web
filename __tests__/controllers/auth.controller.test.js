const request = require('supertest');
const express = require('express');

jest.mock('../../src/services/auth.service');
jest.mock('../../src/services/email.service');
jest.mock('../../src/utils/jwt', () => ({
  verifyToken: jest.fn(),
  decodeToken: jest.fn(),
  generateAccessToken: jest.fn(),
  generateRefreshToken: jest.fn(),
}));

describe('Auth Controller', () => {
  let app;
  let authService;

  const createApp = (mockUser = { id: 1, email: 'test@example.com' }) => {
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
      req.user = mockUser;
      next();
    });

    const authController = require('../../src/controllers/auth.controller');
    app.post('/auth/register', authController.register);
    app.post('/auth/login', authController.login);
    app.post('/auth/logout', authController.logout);
    app.post('/auth/refresh', authController.refresh);
    app.post('/auth/forgot-password', authController.forgotPassword);
    app.post('/auth/reset-password', authController.resetPassword);
    app.get('/auth/me', authController.getMe);

    return app;
  };

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    authService = require('../../src/services/auth.service');
  });

  describe('register', () => {
    it('returns 201 on successful registration', async () => {
      authService.register.mockResolvedValue({
        user: { id: 1, email: 'test@example.com', nickname: 'TestUser' },
        accessToken: 'token',
        refreshToken: 'refresh',
      });

      app = createApp();
      const res = await request(app)
        .post('/auth/register')
        .send({ email: 'test@example.com', password: 'password123', nickname: 'TestUser' });

      expect(res.status).toBe(201);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('注册成功');
      expect(res.body.data.user.email).toBe('test@example.com');
    });

    it('returns 400 on duplicate email', async () => {
      authService.register.mockRejectedValue(new Error('邮箱已被注册'));

      app = createApp();
      const res = await request(app)
        .post('/auth/register')
        .send({ email: 'exists@example.com', password: 'password123', nickname: 'TestUser' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(4001);
      expect(res.body.message).toBe('邮箱已被注册');
    });
  });

  describe('login', () => {
    it('returns 200 on successful login', async () => {
      authService.login.mockResolvedValue({
        user: { id: 1, email: 'test@example.com' },
        accessToken: 'token',
        refreshToken: 'refresh',
        roles: ['user'],
      });

      app = createApp();
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('登录成功');
      expect(res.body.data.accessToken).toBe('token');
    });

    it('returns 401 on invalid credentials', async () => {
      authService.login.mockRejectedValue(new Error('邮箱或密码错误'));

      app = createApp();
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'test@example.com', password: 'wrong' });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe(4002);
      expect(res.body.message).toBe('邮箱或密码错误');
    });

    it('passes ip to service', async () => {
      authService.login.mockResolvedValue({ user: {}, accessToken: 't', refreshToken: 'r', roles: [] });

      app = createApp();
      await request(app)
        .post('/auth/login')
        .send({ email: 'test@example.com', password: 'pass' });

      expect(authService.login).toHaveBeenCalledWith('test@example.com', 'pass', expect.any(String));
    });
  });

  describe('logout', () => {
    it('returns 200 on successful logout', async () => {
      const jwt = require('../../src/utils/jwt');
      jwt.verifyToken.mockReturnValue({ userId: 1 });
      authService.logout.mockResolvedValue(undefined);

      app = createApp();
      const res = await request(app)
        .post('/auth/logout')
        .set('Authorization', 'Bearer sometoken');

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('退出成功');
      expect(authService.logout).toHaveBeenCalledWith(1, 'sometoken');
    });
  });

  describe('refresh', () => {
    it('returns 200 on successful token refresh', async () => {
      authService.refreshTokenByToken.mockResolvedValue({ accessToken: 'new', refreshToken: 'new-refresh' });

      app = createApp();
      const res = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: 'old-refresh' });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('刷新成功');
      expect(authService.refreshTokenByToken).toHaveBeenCalledWith('old-refresh');
    });

    it('returns 401 on invalid refresh token', async () => {
      authService.refreshTokenByToken.mockRejectedValue(new Error('无效的刷新令牌'));

      app = createApp();
      const res = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: 'invalid' });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe(4004);
    });
  });

  describe('forgotPassword', () => {
    it('returns 200 on forgot password request', async () => {
      authService.forgotPassword.mockResolvedValue({ message: '如果邮箱存在，重置链接已发送' });

      app = createApp();
      const res = await request(app)
        .post('/auth/forgot-password')
        .send({ email: 'test@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('如果邮箱存在，重置链接已发送');
      expect(authService.forgotPassword).toHaveBeenCalledWith('test@example.com');
    });
  });

  describe('resetPassword', () => {
    it('returns 200 on successful password reset', async () => {
      authService.resetPassword.mockResolvedValue({ message: '密码重置成功' });

      app = createApp();
      const res = await request(app)
        .post('/auth/reset-password')
        .send({ token: 'validtoken', password: 'newpassword123' });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('密码重置成功');
    });

    it('returns 400 on invalid token', async () => {
      authService.resetPassword.mockRejectedValue(new Error('无效的重置令牌'));

      app = createApp();
      const res = await request(app)
        .post('/auth/reset-password')
        .send({ token: 'invalid', password: 'newpassword123' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(4006);
    });
  });

  describe('getMe', () => {
    it('returns 200 with user data', async () => {
      authService.getMe.mockResolvedValue({
        id: 1, email: 'test@example.com', nickname: 'TestUser', roles: ['user'],
      });

      app = createApp();
      const res = await request(app).get('/auth/me');

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe('test@example.com');
      expect(authService.getMe).toHaveBeenCalledWith(1);
    });

    it('returns error if user not found', async () => {
      authService.getMe.mockRejectedValue(new Error('用户不存在'));

      app = createApp();
      const res = await request(app).get('/auth/me');

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(4007);
    });
  });
});
