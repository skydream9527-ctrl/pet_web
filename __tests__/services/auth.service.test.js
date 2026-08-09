const { hashPassword, comparePassword } = require('../../src/utils/bcrypt');
const { generateAccessToken, generateRefreshToken } = require('../../src/utils/jwt');
const { getClient } = require('../../src/config/redis');
const { sendPasswordResetEmail } = require('../../src/services/email.service');

jest.mock('../../src/utils/bcrypt');
jest.mock('../../src/utils/jwt');
jest.mock('../../src/config/redis');
jest.mock('../../src/services/email.service');
jest.mock('../../src/middlewares/rateLimiter', () => ({
  loginLimiter: (req, res, next) => next(),
  apiLimiter: (req, res, next) => next(),
  registerLimiter: (req, res, next) => next(),
  forgotPasswordLimiter: (req, res, next) => next(),
  loginAccountLimiter: () => (req, res, next) => next(),
  recordLoginFailure: jest.fn().mockResolvedValue(undefined),
  clearLoginFailure: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../src/middlewares/auth', () => ({
  invalidateUserAuthCache: jest.fn().mockResolvedValue(undefined),
  USER_AUTH_CACHE_KEY: (userId) => `user_auth:${userId}`,
}));

const mockRedisClient = {
  set: jest.fn().mockResolvedValue('OK'),
  get: jest.fn().mockResolvedValue('mock-refresh-token'),
  del: jest.fn().mockResolvedValue(1),
};

describe('Auth Service', () => {
  let authService;
  let User, Role, UserRole, PasswordReset;

  beforeEach(() => {
    jest.resetAllMocks();

    jest.mock('../../src/models', () => ({
      User: {
        findOne: jest.fn(),
        findByPk: jest.fn(),
        create: jest.fn(),
      },
      Role: { findOne: jest.fn() },
      UserRole: { create: jest.fn() },
      PasswordReset: { findOne: jest.fn(), create: jest.fn() },
      Address: {},
      Favorite: {},
      History: {},
    }));

    getClient.mockReturnValue(mockRedisClient);
    hashPassword.mockResolvedValue('$2b$10$hashedpassword');
    comparePassword.mockResolvedValue(true);
    generateAccessToken.mockReturnValue('mock-access-token');
    generateRefreshToken.mockReturnValue('mock-refresh-token');
    sendPasswordResetEmail.mockResolvedValue({});

    const models = require('../../src/models');
    User = models.User;
    Role = models.Role;
    UserRole = models.UserRole;
    PasswordReset = models.PasswordReset;
    authService = require('../../src/services/auth.service');
  });

  describe('register', () => {
    it('throws error if email already exists', async () => {
      User.findOne.mockResolvedValue({ id: 1 });

      await expect(
        authService.register('test@example.com', 'password123', 'TestUser')
      ).rejects.toThrow('邮箱已被注册');

      expect(User.create).not.toHaveBeenCalled();
    });

    it('creates user with hashed password', async () => {
      User.findOne.mockResolvedValue(null);
      const createdUser = {
        id: 1,
        email: 'test@example.com',
        nickname: 'TestUser',
        toJSON: () => ({ id: 1, email: 'test@example.com', nickname: 'TestUser', password: '$2b$10$hashedpassword' }),
      };
      User.create.mockResolvedValue(createdUser);
      Role.findOne.mockResolvedValue({ id: 2, name: 'user' });
      UserRole.create.mockResolvedValue({});

      const result = await authService.register('test@example.com', 'password123', 'TestUser');

      expect(hashPassword).toHaveBeenCalledWith('password123');
      expect(User.create).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: '$2b$10$hashedpassword',
        nickname: 'TestUser',
      });
      expect(Role.findOne).toHaveBeenCalledWith({ where: { name: 'user' } });
      expect(UserRole.create).toHaveBeenCalledWith({ userId: 1, roleId: 2 });
      expect(result.accessToken).toBe('mock-access-token');
      expect(result.refreshToken).toBe('mock-refresh-token');
    });

    it('stores refresh token in Redis with 7d expiry', async () => {
      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        nickname: 'TestUser',
        toJSON: () => ({ id: 1, email: 'test@example.com', nickname: 'TestUser' }),
      });
      Role.findOne.mockResolvedValue({ id: 2, name: 'user' });
      UserRole.create.mockResolvedValue({});

      await authService.register('test@example.com', 'password123', 'TestUser');

      expect(mockRedisClient.set).toHaveBeenCalledWith(
        'refresh_token:1',
        'mock-refresh-token',
        { EX: 7 * 24 * 60 * 60 }
      );
    });

    it('excludes password from returned user data', async () => {
      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        nickname: 'TestUser',
        toJSON: () => ({ id: 1, email: 'test@example.com', password: 'hashed' }),
      });
      Role.findOne.mockResolvedValue(null);

      const result = await authService.register('test@example.com', 'password123', 'TestUser');

      expect(result.user.password).toBeUndefined();
    });

    it('handles missing user role gracefully', async () => {
      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        nickname: 'TestUser',
        toJSON: () => ({ id: 1, email: 'test@example.com' }),
      });
      Role.findOne.mockResolvedValue(null);

      const result = await authService.register('test@example.com', 'password123', 'TestUser');

      expect(UserRole.create).not.toHaveBeenCalled();
      expect(result.user).toBeDefined();
    });
  });

  describe('login', () => {
    const createMockUser = () => ({
      id: 1,
      email: 'test@example.com',
      password: '$2b$10$hashedpassword',
      status: 1,
      Roles: [{ id: 2, name: 'user' }],
      update: jest.fn().mockResolvedValue({}),
      toJSON: function () {
        return { id: this.id, email: this.email, password: this.password, status: this.status, Roles: this.Roles };
      },
    });

    it('throws error if user not found', async () => {
      User.findOne.mockResolvedValue(null);

      await expect(
        authService.login('notfound@example.com', 'password123', '127.0.0.1')
      ).rejects.toThrow('邮箱或密码错误');
    });

    it('throws error if user is disabled', async () => {
      const mockUser = createMockUser();
      mockUser.status = 0;
      User.findOne.mockResolvedValue(mockUser);

      await expect(
        authService.login('test@example.com', 'password123', '127.0.0.1')
      ).rejects.toThrow('账号已被禁用');
    });

    it('throws error if password is incorrect', async () => {
      comparePassword.mockResolvedValue(false);
      User.findOne.mockResolvedValue(createMockUser());

      await expect(
        authService.login('test@example.com', 'wrongpassword', '127.0.0.1')
      ).rejects.toThrow('邮箱或密码错误');
    });

    it('updates lastLoginAt and lastLoginIp', async () => {
      const mockUser = createMockUser();
      User.findOne.mockResolvedValue(mockUser);

      await authService.login('test@example.com', 'password123', '192.168.1.1');

      expect(mockUser.update).toHaveBeenCalledWith({
        lastLoginAt: expect.any(Date),
        lastLoginIp: '192.168.1.1',
      });
    });

    it('stores refresh token in Redis', async () => {
      User.findOne.mockResolvedValue(createMockUser());

      await authService.login('test@example.com', 'password123', '127.0.0.1');

      expect(mockRedisClient.set).toHaveBeenCalledWith(
        'refresh_token:1',
        'mock-refresh-token',
        { EX: 7 * 24 * 60 * 60 }
      );
    });

    it('returns user, tokens, and roles', async () => {
      User.findOne.mockResolvedValue(createMockUser());

      const result = await authService.login('test@example.com', 'password123', '127.0.0.1');

      expect(result.user).toBeDefined();
      expect(result.user.password).toBeUndefined();
      expect(result.accessToken).toBe('mock-access-token');
      expect(result.refreshToken).toBe('mock-refresh-token');
      expect(result.roles).toEqual(['user']);
    });
  });

  describe('logout', () => {
    it('deletes refresh token from Redis', async () => {
      await authService.logout(1, 'some-token');

      expect(mockRedisClient.del).toHaveBeenCalledWith('refresh_token:1');
    });

    it('blacklists token with 15min expiry', async () => {
      await authService.logout(1, 'some-token');

      expect(mockRedisClient.set).toHaveBeenCalledWith(
        'blacklist:some-token',
        '1',
        { EX: 15 * 60 }
      );
    });

    it('does not blacklist if token is not provided', async () => {
      await authService.logout(1, null);

      expect(mockRedisClient.del).toHaveBeenCalledWith('refresh_token:1');
      expect(mockRedisClient.set).not.toHaveBeenCalled();
    });
  });

  describe('refreshToken', () => {
    it('throws error if stored token does not match', async () => {
      mockRedisClient.get.mockResolvedValue('different-token');

      await expect(authService.refreshToken(1, 'some-token')).rejects.toThrow('无效的刷新令牌');
    });

    it('throws error if no stored token exists', async () => {
      mockRedisClient.get.mockResolvedValue(null);

      await expect(authService.refreshToken(1, 'some-token')).rejects.toThrow('无效的刷新令牌');
    });

    it('throws error if user does not exist', async () => {
      mockRedisClient.get.mockResolvedValue('some-token');
      User.findByPk.mockResolvedValue(null);

      await expect(authService.refreshToken(1, 'some-token')).rejects.toThrow('用户不存在');
    });

    it('generates new tokens and updates Redis', async () => {
      mockRedisClient.get.mockResolvedValue('some-token');
      User.findByPk.mockResolvedValue({ id: 1, email: 'test@example.com' });

      const result = await authService.refreshToken(1, 'some-token');

      expect(generateAccessToken).toHaveBeenCalledWith({ userId: 1, email: 'test@example.com' });
      expect(generateRefreshToken).toHaveBeenCalledWith({ userId: 1, email: 'test@example.com' });
      expect(mockRedisClient.set).toHaveBeenCalledWith(
        'refresh_token:1',
        'mock-refresh-token',
        { EX: 7 * 24 * 60 * 60 }
      );
      expect(result.accessToken).toBe('mock-access-token');
      expect(result.refreshToken).toBe('mock-refresh-token');
    });
  });

  describe('forgotPassword', () => {
    it('returns success message even if user does not exist', async () => {
      User.findOne.mockResolvedValue(null);

      const result = await authService.forgotPassword('notfound@example.com');

      expect(result.message).toBe('如果邮箱存在，重置链接已发送');
      expect(PasswordReset.create).not.toHaveBeenCalled();
      expect(sendPasswordResetEmail).not.toHaveBeenCalled();
    });

    it('creates password reset record and sends email for existing user', async () => {
      User.findOne.mockResolvedValue({ id: 1, email: 'test@example.com' });
      PasswordReset.create.mockResolvedValue({});

      const result = await authService.forgotPassword('test@example.com');

      expect(PasswordReset.create).toHaveBeenCalledWith({
        userId: 1,
        token: expect.any(String),
        expiresAt: expect.any(Date),
      });
      expect(sendPasswordResetEmail).toHaveBeenCalledWith('test@example.com', expect.any(String));
      expect(result.message).toBe('如果邮箱存在，重置链接已发送');
    });

    it('generates 64-character hex token', async () => {
      User.findOne.mockResolvedValue({ id: 1, email: 'test@example.com' });
      PasswordReset.create.mockResolvedValue({});

      await authService.forgotPassword('test@example.com');

      const token = PasswordReset.create.mock.calls[0][0].token;
      expect(token).toHaveLength(64);
      expect(token).toMatch(/^[0-9a-f]+$/);
    });

    it('sets expiry to 1 hour from now', async () => {
      const before = Date.now();
      User.findOne.mockResolvedValue({ id: 1, email: 'test@example.com' });
      PasswordReset.create.mockResolvedValue({});

      await authService.forgotPassword('test@example.com');

      const expiresAt = PasswordReset.create.mock.calls[0][0].expiresAt;
      const diff = expiresAt.getTime() - before;
      expect(diff).toBeLessThanOrEqual(60 * 60 * 1000 + 100);
      expect(diff).toBeGreaterThanOrEqual(60 * 60 * 1000 - 100);
    });
  });

  describe('resetPassword', () => {
    it('throws error if token is invalid', async () => {
      PasswordReset.findOne.mockResolvedValue(null);

      await expect(authService.resetPassword('invalidtoken', 'newpassword')).rejects.toThrow('无效或已过期的重置令牌');
    });

    it('throws error if token has been used', async () => {
      PasswordReset.findOne.mockResolvedValue(null);

      await expect(authService.resetPassword('usedtoken', 'newpassword')).rejects.toThrow('无效或已过期的重置令牌');
    });

    it('throws error if token has expired', async () => {
      PasswordReset.findOne.mockResolvedValue({
        id: 1, token: 'expiredtoken', used: false,
        expiresAt: new Date(Date.now() - 3600000), userId: 1,
        User: { id: 1, email: 'test@example.com', update: jest.fn().mockResolvedValue({}) },
        update: jest.fn().mockResolvedValue({}),
      });

      await expect(authService.resetPassword('expiredtoken', 'newpassword')).rejects.toThrow('无效或已过期的重置令牌');
    });

    it('hashes new password and updates user', async () => {
      const mockUserUpdate = jest.fn().mockResolvedValue({});
      const mockRecordUpdate = jest.fn().mockResolvedValue({});
      PasswordReset.findOne.mockResolvedValue({
        id: 1, token: 'validtoken', used: false,
        expiresAt: new Date(Date.now() + 3600000), userId: 1,
        User: { id: 1, email: 'test@example.com', update: mockUserUpdate },
        update: mockRecordUpdate,
      });

      const result = await authService.resetPassword('validtoken', 'newpassword123');

      expect(hashPassword).toHaveBeenCalledWith('newpassword123');
      expect(mockUserUpdate).toHaveBeenCalledWith({ password: '$2b$10$hashedpassword', passwordChangedAt: expect.any(Date) });
      expect(result.message).toBe('密码重置成功');
    });

    it('marks token as used', async () => {
      const mockUserUpdate = jest.fn().mockResolvedValue({});
      const mockRecordUpdate = jest.fn().mockResolvedValue({});
      PasswordReset.findOne.mockResolvedValue({
        id: 1, token: 'validtoken', used: false,
        expiresAt: new Date(Date.now() + 3600000), userId: 1,
        User: { id: 1, email: 'test@example.com', update: mockUserUpdate },
        update: mockRecordUpdate,
      });

      await authService.resetPassword('validtoken', 'newpassword123');

      expect(mockRecordUpdate).toHaveBeenCalledWith({ used: true });
    });

    it('deletes refresh tokens from Redis', async () => {
      const mockUserUpdate = jest.fn().mockResolvedValue({});
      const mockRecordUpdate = jest.fn().mockResolvedValue({});
      PasswordReset.findOne.mockResolvedValue({
        id: 1, token: 'validtoken', used: false,
        expiresAt: new Date(Date.now() + 3600000), userId: 1,
        User: { id: 1, email: 'test@example.com', update: mockUserUpdate },
        update: mockRecordUpdate,
      });

      await authService.resetPassword('validtoken', 'newpassword123');

      expect(mockRedisClient.del).toHaveBeenCalledWith('refresh_token:1');
    });
  });

  describe('getMe', () => {
    it('throws error if user not found', async () => {
      User.findOne.mockResolvedValue(null);

      await expect(authService.getMe(999)).rejects.toThrow('用户不存在');
    });

    it('returns user with roles excluding password', async () => {
      User.findOne.mockResolvedValue({
        id: 1, email: 'test@example.com', nickname: 'TestUser',
        Roles: [{ id: 2, name: 'user' }, { id: 3, name: 'admin' }],
        toJSON: () => ({
          id: 1, email: 'test@example.com', nickname: 'TestUser',
          Roles: [{ id: 2, name: 'user' }, { id: 3, name: 'admin' }],
        }),
      });

      const result = await authService.getMe(1);

      expect(User.findOne).toHaveBeenCalledWith({
        where: { id: 1 },
        attributes: { exclude: ['password'] },
        include: [{ model: Role, through: { attributes: [] } }],
      });
      expect(result.roles).toEqual(['user', 'admin']);
      expect(result.password).toBeUndefined();
    });

    it('returns empty roles array if no roles', async () => {
      User.findOne.mockResolvedValue({
        id: 1, email: 'test@example.com', Roles: [],
        toJSON: () => ({ id: 1, email: 'test@example.com', Roles: [] }),
      });

      const result = await authService.getMe(1);

      expect(result.roles).toEqual([]);
    });
  });
});
