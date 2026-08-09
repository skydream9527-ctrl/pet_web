const request = require('supertest');
const jwt = require('jsonwebtoken');

const mockModels = {
  User: {
    findOne: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
    findAndCountAll: jest.fn(),
  },
  Role: { findOne: jest.fn(), findAll: jest.fn(), findByPk: jest.fn() },
  UserRole: { create: jest.fn(), destroy: jest.fn(), bulkCreate: jest.fn() },
  Permission: { findAll: jest.fn() },
  RolePermission: { destroy: jest.fn(), bulkCreate: jest.fn() },
  Address: {
    findAll: jest.fn(),
    create: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
  },
  Favorite: { findAll: jest.fn(), findOrCreate: jest.fn(), destroy: jest.fn() },
  History: { findAll: jest.fn(), create: jest.fn(), destroy: jest.fn() },
  PasswordReset: { findOne: jest.fn(), create: jest.fn() },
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
    define: jest.fn().mockReturnValue({ belongsToMany: jest.fn(), hasMany: jest.fn(), belongsTo: jest.fn() }),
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

function generateToken(payload) {
  return jwt.sign(payload, 'test-secret-key', { expiresIn: '15m' });
}

function mockUser(id = 1, email = 'user@test.com') {
  return {
    id,
    email,
    nickname: 'TestUser',
    status: 1,
    password: '$2b$10$hashedpassword123',
    Roles: [{ id: 1, name: 'user' }],
    update: jest.fn().mockResolvedValue({}),
    toJSON() {
      return { id: this.id, email: this.email, nickname: this.nickname, status: this.status };
    },
  };
}

describe('Integration: User API', () => {
  let authToken;

  beforeEach(() => {
    jest.clearAllMocks();
    mockRedisClient.get.mockResolvedValue(null);
    mockRedisClient.set.mockResolvedValue('OK');
    mockRedisClient.del.mockResolvedValue(1);
    require('../../src/utils/bcrypt').comparePassword.mockResolvedValue(true);
    authToken = generateToken({ userId: 1, email: 'user@test.com' });
    mockModels.User.findByPk.mockResolvedValue(mockUser());
  });

  describe('PUT /api/user/profile', () => {
    it('should update nickname successfully', async () => {
      const res = await request(app)
        .put('/api/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ nickname: 'NewNickname' });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('更新成功');
    });

    it('should return 401 without token', async () => {
      const res = await request(app).put('/api/user/profile').send({ nickname: 'NewNickname' });
      expect(res.status).toBe(401);
      expect(res.body.code).toBe(1005);
    });
  });

  describe('PUT /api/user/password', () => {
    it('should change password successfully', async () => {
      const res = await request(app)
        .put('/api/user/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ oldPassword: 'oldpass123', newPassword: 'newpass123' });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('密码更新成功');
      expect(mockRedisClient.del).toHaveBeenCalledWith('refresh_token:1');
    });

    it('should return error when old password is wrong', async () => {
      require('../../src/utils/bcrypt').comparePassword.mockResolvedValue(false);
      const res = await request(app)
        .put('/api/user/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ oldPassword: 'wrongpass', newPassword: 'newpass123' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(5003);
      expect(res.body.message).toBe('原密码错误');
    });
  });

  describe('POST /api/user/addresses', () => {
    const validAddress = {
      name: '张三',
      phone: '13800138000',
      province: '北京市',
      city: '北京市',
      district: '朝阳区',
      address: '某街道某号',
      isDefault: false,
    };

    it('should create address successfully', async () => {
      mockModels.Address.count.mockResolvedValue(0);
      mockModels.Address.create.mockResolvedValue({ id: 1, userId: 1, ...validAddress });

      const res = await request(app)
        .post('/api/user/addresses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validAddress);

      expect(res.status).toBe(201);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('地址创建成功');
    });

    it('should return 400 for invalid phone format', async () => {
      const res = await request(app)
        .post('/api/user/addresses')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ ...validAddress, phone: '123456' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(4000);
    });

    it('should return 400 when max 10 addresses reached', async () => {
      mockModels.Address.count.mockResolvedValue(10);
      const res = await request(app)
        .post('/api/user/addresses')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validAddress);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(5006);
      expect(res.body.message).toBe('最多只能添加10个地址');
    });
  });

  describe('PUT /api/user/addresses/:id/default', () => {
    it('should set default address successfully', async () => {
      const addr = {
        id: 1, userId: 1, name: '张三', phone: '13800138000',
        province: '北京市', city: '北京市', district: '朝阳区',
        address: '某街道某号', isDefault: false, update: jest.fn().mockResolvedValue({}),
      };
      mockModels.Address.findOne.mockResolvedValue(addr);
      mockModels.Address.update.mockResolvedValue([1]);

      const res = await request(app)
        .put('/api/user/addresses/1/default')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('设置成功');
    });

    it('should return 400 for non-existent address', async () => {
      mockModels.Address.findOne.mockResolvedValue(null);
      const res = await request(app)
        .put('/api/user/addresses/999/default')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(5009);
      expect(res.body.message).toBe('地址不存在');
    });
  });

  describe('DELETE /api/user/addresses/:id', () => {
    it('should delete address successfully', async () => {
      mockModels.Address.findOne.mockResolvedValue({
        id: 1, userId: 1, destroy: jest.fn().mockResolvedValue({}),
      });
      const res = await request(app)
        .delete('/api/user/addresses/1')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('地址已删除');
    });

    it('should return 400 for non-existent address', async () => {
      mockModels.Address.findOne.mockResolvedValue(null);
      const res = await request(app)
        .delete('/api/user/addresses/999')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(5008);
      expect(res.body.message).toBe('地址不存在');
    });
  });

  describe('POST /api/user/favorites', () => {
    it('should add favorite successfully', async () => {
      mockModels.Favorite.findOrCreate.mockResolvedValue([{ id: 1, userId: 1, productId: 100 }, true]);
      const res = await request(app)
        .post('/api/user/favorites')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ productId: 100 });

      expect(res.status).toBe(201);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('收藏成功');
    });

    it('should return existing favorite for duplicate', async () => {
      mockModels.Favorite.findOrCreate.mockResolvedValue([{ id: 1, userId: 1, productId: 100 }, false]);
      const res = await request(app)
        .post('/api/user/favorites')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ productId: 100 });

      expect(res.status).toBe(201);
      expect(res.body.code).toBe(0);
      expect(res.body.data.isNew).toBe(false);
    });
  });

  describe('DELETE /api/user/favorites/:productId', () => {
    it('should remove favorite successfully', async () => {
      mockModels.Favorite.destroy.mockResolvedValue(1);
      const res = await request(app)
        .delete('/api/user/favorites/100')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('已取消收藏');
    });

    it('should return 400 for non-existent favorite', async () => {
      mockModels.Favorite.destroy.mockResolvedValue(0);
      const res = await request(app)
        .delete('/api/user/favorites/999')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(5012);
      expect(res.body.message).toBe('收藏不存在');
    });
  });

  describe('GET /api/user/history', () => {
    it('should get browsing history', async () => {
      mockModels.History.findAll.mockResolvedValue([
        { id: 1, userId: 1, productId: 100, viewedAt: new Date() },
        { id: 2, userId: 1, productId: 101, viewedAt: new Date() },
      ]);
      const res = await request(app)
        .get('/api/user/history')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.data).toHaveLength(2);
    });
  });

  describe('DELETE /api/user/history', () => {
    it('should clear history', async () => {
      mockModels.History.destroy.mockResolvedValue(5);
      const res = await request(app)
        .delete('/api/user/history')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('历史记录已清空');
      expect(res.body.data.count).toBe(5);
    });
  });

  describe('DELETE /api/user/account', () => {
    it('should soft delete account', async () => {
      const res = await request(app)
        .delete('/api/user/account')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('账号已注销');
      expect(mockRedisClient.del).toHaveBeenCalledWith('refresh_token:1');
    });
  });
});
