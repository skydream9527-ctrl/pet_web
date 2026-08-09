const request = require('supertest');
const jwt = require('jsonwebtoken');

const mockModels = {
  User: {
    findOne: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
    findAndCountAll: jest.fn(),
  },
  Role: {
    findOne: jest.fn(),
    findAll: jest.fn(),
    findByPk: jest.fn(),
  },
  UserRole: {
    create: jest.fn(),
    destroy: jest.fn(),
    bulkCreate: jest.fn(),
  },
  Permission: {
    findAll: jest.fn(),
  },
  RolePermission: {
    destroy: jest.fn(),
    bulkCreate: jest.fn(),
  },
  Address: {
    findAll: jest.fn(),
    create: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
  },
  Favorite: {
    findAll: jest.fn(),
    findOrCreate: jest.fn(),
    destroy: jest.fn(),
  },
  History: {
    findAll: jest.fn(),
    create: jest.fn(),
    destroy: jest.fn(),
  },
  PasswordReset: {
    findOne: jest.fn(),
    create: jest.fn(),
  },
};
// 为 mock model 添加 Sequelize 关联方法（shop/pet-game 模块 require 时调用）
Object.values(mockModels).forEach((m) => {
  if (m && typeof m === 'object' && !Array.isArray(m)) {
    m.hasMany = m.hasMany || jest.fn();
    m.belongsTo = m.belongsTo || jest.fn();
    m.belongsToMany = m.belongsToMany || jest.fn();
    m.hasOne = m.hasOne || jest.fn();
  }
});


const mockRedisClient = {
  connect: jest.fn().mockResolvedValue(undefined),
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue('OK'),
  del: jest.fn().mockResolvedValue(1),
  on: jest.fn(),
};

jest.mock('../../src/config/database', () => ({
  sequelize: {
    authenticate: jest.fn().mockResolvedValue(undefined),
    define: jest.fn().mockReturnValue({
      belongsToMany: jest.fn(),
      hasMany: jest.fn(),
      belongsTo: jest.fn(),
    }),
  },
  connectDB: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../src/config/redis', () => ({
  connectRedis: jest.fn().mockResolvedValue(undefined),
  getClient: jest.fn(() => mockRedisClient),
}));

jest.mock('../../src/config/email', () => ({
  verifyConnection: jest.fn().mockResolvedValue(true),
  createTransporter: jest.fn().mockReturnValue({ sendMail: jest.fn().mockResolvedValue({}) }),
}));

jest.mock('../../src/config', () => ({
  env: 'test',
  port: 3000,
  frontendUrl: 'http://localhost:5173',
  jwt: { secret: 'test-secret-key', accessExpiresIn: '15m', refreshExpiresIn: '7d' },
}));

jest.mock('../../src/models', () => mockModels);
jest.mock('../../src/services/email.service', () => ({ sendPasswordResetEmail: jest.fn().mockResolvedValue({}) }));
jest.mock('../../src/utils/bcrypt', () => ({
  hashPassword: jest.fn().mockResolvedValue('$2b$10$hashedpassword123'),
  comparePassword: jest.fn().mockResolvedValue(true),
}));

const app = require('../../src/app');

function generateToken(payload, expiresIn = '15m') {
  return jwt.sign(payload, 'test-secret-key', { expiresIn });
}

function generateExpiredToken(payload) {
  return jwt.sign(payload, 'test-secret-key', { expiresIn: '-1s' });
}

function mockUser(id = 1, email = 'user@test.com', roles = ['user']) {
  return {
    id,
    email,
    nickname: 'TestUser',
    status: 1,
    Roles: roles.map((name, i) => ({ id: i + 1, name })),
    toJSON() {
      return { id: this.id, email: this.email, nickname: this.nickname, status: this.status, Roles: this.Roles };
    },
  };
}

describe('Integration: Auth API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRedisClient.get.mockResolvedValue(null);
    mockRedisClient.set.mockResolvedValue('OK');
    mockRedisClient.del.mockResolvedValue(1);
    require('../../src/utils/bcrypt').comparePassword.mockResolvedValue(true);
    require('../../src/utils/bcrypt').hashPassword.mockResolvedValue('$2b$10$hashedpassword123');
    mockModels.User.findByPk.mockResolvedValue(mockUser());
    mockModels.User.findOne.mockResolvedValue(mockUser());
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      mockModels.User.findOne.mockResolvedValue(null);
      const user = { id: 1, email: 'newuser@test.com', nickname: 'NewUser', password: '$2b$10$hash' };
      user.toJSON = () => user;
      mockModels.User.create.mockResolvedValue(user);
      mockModels.Role.findOne.mockResolvedValue({ id: 1, name: 'user' });
      mockModels.UserRole.create.mockResolvedValue({});

      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'newuser@test.com', password: 'password123', nickname: 'NewUser' });

      expect(res.status).toBe(201);
      expect(res.body.code).toBe(0);
      expect(res.body.data.user.email).toBe('newuser@test.com');
      expect(res.body.data.accessToken).toBeDefined();
    });

    it('should return 400 with code 4001 for duplicate email', async () => {
      mockModels.User.findOne.mockResolvedValue({ id: 1, email: 'existing@test.com' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'existing@test.com', password: 'password123', nickname: 'Existing' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(4001);
      expect(res.body.message).toBe('邮箱已被注册');
    });

    it('should return 400 for invalid email format', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'invalid-email', password: 'password123', nickname: 'Test' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(4000);
    });

    it('should return 400 for short password', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@test.com', password: '123', nickname: 'Test' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(4000);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login successfully', async () => {
      const user = mockUser();
      user.update = jest.fn().mockResolvedValue({});
      mockModels.User.findOne.mockResolvedValue(user);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'user@test.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.data.user.email).toBe('user@test.com');
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.roles).toEqual(['user']);
    });

    it('should return 401 with code 4002 for wrong password', async () => {
      require('../../src/utils/bcrypt').comparePassword.mockResolvedValue(false);
      const user = mockUser();
      mockModels.User.findOne.mockResolvedValue(user);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'user@test.com', password: 'wrongpassword' });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe(4002);
    });

    it('should return 401 with code 4002 for non-existent user', async () => {
      mockModels.User.findOne.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nouser@test.com', password: 'password123' });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe(4002);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return user info with valid token', async () => {
      const token = generateToken({ userId: 1, email: 'user@test.com' });
      mockModels.User.findByPk.mockResolvedValue(mockUser());

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.data.email).toBe('user@test.com');
      expect(res.body.data.roles).toEqual(['user']);
    });

    it('should return 401 with code 1005 without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.code).toBe(1005);
    });

    it('should return 401 with code 1006 for expired token', async () => {
      const expiredToken = generateExpiredToken({ userId: 1, email: 'user@test.com' });
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(res.status).toBe(401);
      expect(res.body.code).toBe(1006);
    });

    it('should return 401 with code 1005 for blacklisted token', async () => {
      const token = generateToken({ userId: 1, email: 'user@test.com' });
      mockRedisClient.get.mockResolvedValue('1');
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(401);
      expect(res.body.code).toBe(1005);
    });
  });

  describe('POST /api/auth/refresh-token', () => {
    it('should refresh tokens successfully', async () => {
      const refreshToken = generateToken({ userId: 1, email: 'user@test.com' }, '7d');
      mockRedisClient.get.mockImplementation((key) => {
        if (key.startsWith('blacklist:')) return Promise.resolve(null);
        return Promise.resolve(refreshToken);
      });
      mockModels.User.findByPk.mockResolvedValue(mockUser());

      const res = await request(app)
        .post('/api/auth/refresh-token')
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.data.accessToken).toBeDefined();
    });

    it('should return 401 for invalid refresh token', async () => {
      const token = generateToken({ userId: 1, email: 'user@test.com' });
      mockRedisClient.get.mockImplementation((key) => {
        if (key.startsWith('blacklist:')) return Promise.resolve(null);
        return Promise.resolve('different-token');
      });
      mockModels.User.findByPk.mockResolvedValue(mockUser());

      const res = await request(app)
        .post('/api/auth/refresh-token')
        .set('Authorization', `Bearer ${token}`)
        .send({ refreshToken: 'wrong-token' });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe(4004);
    });
  });

  describe('POST /api/auth/forgot-password', () => {
    it('should return success even if email not found', async () => {
      mockModels.User.findOne.mockResolvedValue(null);
      const res = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'nonexistent@test.com' });
      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
    });

    it('should create reset record and send email for existing user', async () => {
      mockModels.User.findOne.mockResolvedValue({ id: 1, email: 'user@test.com' });
      mockModels.PasswordReset.create.mockResolvedValue({});
      const res = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'user@test.com' });
      expect(res.status).toBe(200);
      expect(mockModels.PasswordReset.create).toHaveBeenCalled();
    });

    it('should return 400 for invalid email format', async () => {
      const res = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'invalid-email' });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe(4000);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should logout successfully and blacklist token', async () => {
      const token = generateToken({ userId: 1, email: 'user@test.com' });
      mockModels.User.findByPk.mockResolvedValue(mockUser());
      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('退出成功');
    });

    it('should return 200 without token (logout is public)', async () => {
      const res = await request(app).post('/api/auth/logout');
      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('退出成功');
    });
  });
});
