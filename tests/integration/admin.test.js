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

function mockUserWithRoles(roles) {
  return {
    id: 1,
    email: 'admin@test.com',
    nickname: 'Admin',
    status: 1,
    Roles: roles.map((name, i) => ({ id: i + 1, name })),
  };
}

describe('Integration: Admin API', () => {
  let adminToken;
  let userToken;

  beforeEach(() => {
    jest.clearAllMocks();
    mockRedisClient.get.mockResolvedValue(null);
    mockRedisClient.set.mockResolvedValue('OK');
    mockRedisClient.del.mockResolvedValue(1);
    adminToken = generateToken({ userId: 1, email: 'admin@test.com' });
    userToken = generateToken({ userId: 2, email: 'user@test.com' });
    mockModels.User.findByPk.mockImplementation((id) => {
      if (id === 1) return Promise.resolve(mockUserWithRoles(['admin']));
      if (id === 2) return Promise.resolve({
        id: 2, email: 'user@test.com', nickname: 'User', status: 1,
        Roles: [{ id: 2, name: 'user' }],
      });
      return Promise.resolve({
        id, email: `user${id}@test.com`, nickname: `User${id}`, status: 1,
        Roles: [{ id: 2, name: 'user' }],
        toJSON() {
          return { id: this.id, email: this.email, nickname: this.nickname, status: this.status, Roles: this.Roles };
        },
      });
    });
  });

  describe('GET /api/admin/users', () => {
    it('should return paginated user list for admin', async () => {
      const mockUsers = [
        { id: 1, email: 'user1@test.com', nickname: 'User1', status: 1, Roles: [{ id: 2, name: 'user' }], toJSON() { return { id: this.id, email: this.email, nickname: this.nickname, status: this.status, Roles: this.Roles }; } },
        { id: 2, email: 'user2@test.com', nickname: 'User2', status: 1, Roles: [{ id: 2, name: 'user' }], toJSON() { return { id: this.id, email: this.email, nickname: this.nickname, status: this.status, Roles: this.Roles }; } },
      ];
      mockModels.User.findAndCountAll.mockResolvedValue({ count: 2, rows: mockUsers });

      const res = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ page: 1, pageSize: 10 });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.data.pagination.total).toBe(2);
      expect(res.body.data.list).toHaveLength(2);
    });

    it('should return 403 for non-admin user', async () => {
      const res = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(3001);
    });

    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/admin/users');
      expect(res.status).toBe(401);
      expect(res.body.code).toBe(1005);
    });
  });

  describe('GET /api/admin/users/:id', () => {
    it('should return user detail for admin', async () => {
      const targetUser = {
        id: 3, email: 'target@test.com', nickname: 'TargetUser', status: 1,
        Roles: [{ id: 2, name: 'user' }],
        toJSON() { return { id: this.id, email: this.email, nickname: this.nickname, status: this.status, Roles: this.Roles }; },
      };
      mockModels.User.findByPk.mockImplementation((id) => {
        if (id === 1) return Promise.resolve(mockUserWithRoles(['admin']));
        return Promise.resolve(targetUser);
      });

      const res = await request(app)
        .get('/api/admin/users/3')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.data.email).toBe('target@test.com');
    });

    it('should return 400 for non-existent user', async () => {
      mockModels.User.findByPk.mockImplementation((id) => {
        if (id === 1) return Promise.resolve(mockUserWithRoles(['admin']));
        return Promise.resolve(null);
      });

      const res = await request(app)
        .get('/api/admin/users/999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(6002);
      expect(res.body.message).toBe('用户不存在');
    });

    it('should return 403 for non-admin user', async () => {
      const res = await request(app)
        .get('/api/admin/users/1')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(3001);
    });
  });

  describe('PUT /api/admin/users/:id/status', () => {
    it('should enable/disable user for admin', async () => {
      const targetUser = { id: 3, email: 'target@test.com', status: 1, update: jest.fn().mockResolvedValue({}) };
      mockModels.User.findByPk.mockImplementation((id) => {
        if (id === 1) return Promise.resolve(mockUserWithRoles(['admin']));
        return Promise.resolve(targetUser);
      });

      const res = await request(app)
        .put('/api/admin/users/3/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 0 });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('状态更新成功');
    });

    it('should return 400 for non-existent user', async () => {
      mockModels.User.findByPk.mockImplementation((id) => {
        if (id === 1) return Promise.resolve(mockUserWithRoles(['admin']));
        return Promise.resolve(null);
      });

      const res = await request(app)
        .put('/api/admin/users/999/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 0 });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(6004);
      expect(res.body.message).toBe('用户不存在');
    });

    it('should return 403 for non-admin user', async () => {
      const res = await request(app)
        .put('/api/admin/users/1/status')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 0 });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(3001);
    });
  });

  describe('PUT /api/admin/users/:id/role', () => {
    it('should change user role for admin', async () => {
      const targetUser = { id: 3, email: 'target@test.com', status: 1 };
      mockModels.User.findByPk.mockImplementation((id) => {
        if (id === 1) return Promise.resolve(mockUserWithRoles(['admin']));
        return Promise.resolve(targetUser);
      });
      mockModels.UserRole.destroy.mockResolvedValue(1);
      mockModels.UserRole.bulkCreate.mockResolvedValue([]);
      mockModels.Role.findAll.mockResolvedValue([{ id: 1, name: 'admin' }]);

      const res = await request(app)
        .put('/api/admin/users/3/role')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ roleIds: [1] });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('角色更新成功');
    });

    it('should return 400 for non-existent user', async () => {
      mockModels.User.findByPk.mockImplementation((id) => {
        if (id === 1) return Promise.resolve(mockUserWithRoles(['admin']));
        return Promise.resolve(null);
      });

      const res = await request(app)
        .put('/api/admin/users/999/role')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ roleIds: [1] });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(6006);
      expect(res.body.message).toBe('用户不存在');
    });

    it('should return 403 for non-admin user', async () => {
      const res = await request(app)
        .put('/api/admin/users/1/role')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ roleIds: [1] });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(3001);
    });
  });

  describe('GET /api/admin/roles', () => {
    it('should list all roles for admin', async () => {
      mockModels.Role.findAll.mockResolvedValue([
        { id: 1, name: 'admin', displayName: '管理员' },
        { id: 2, name: 'user', displayName: '普通用户' },
        { id: 3, name: 'operator', displayName: '运营人员' },
      ]);

      const res = await request(app)
        .get('/api/admin/roles')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.data).toHaveLength(3);
    });

    it('should return 403 for non-admin user', async () => {
      const res = await request(app)
        .get('/api/admin/roles')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(3001);
    });
  });

  describe('GET /api/admin/roles/:id/permissions', () => {
    it('should get role permissions for admin', async () => {
      mockModels.Role.findByPk.mockResolvedValue({
        id: 1, name: 'admin', displayName: '管理员',
        Permissions: [
          { id: 1, name: 'user:read', code: 'USER_READ' },
          { id: 2, name: 'user:write', code: 'USER_WRITE' },
        ],
        toJSON() { return { id: this.id, name: this.name, displayName: this.displayName, Permissions: this.Permissions }; },
      });

      const res = await request(app)
        .get('/api/admin/roles/1/permissions')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.data.permissions).toHaveLength(2);
      expect(res.body.data.permissions[0]).toHaveProperty('code');
    });

    it('should return 400 for non-existent role', async () => {
      mockModels.Role.findByPk.mockResolvedValue(null);

      const res = await request(app)
        .get('/api/admin/roles/999/permissions')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(6009);
      expect(res.body.message).toBe('角色不存在');
    });

    it('should return 403 for non-admin user', async () => {
      const res = await request(app)
        .get('/api/admin/roles/1/permissions')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(3001);
    });
  });

  describe('PUT /api/admin/roles/:id/permissions', () => {
    it('should update role permissions for admin', async () => {
      mockModels.Role.findByPk.mockResolvedValue({ id: 1, name: 'admin' });
      mockModels.RolePermission.destroy.mockResolvedValue(1);
      mockModels.RolePermission.bulkCreate.mockResolvedValue([]);

      const res = await request(app)
        .put('/api/admin/roles/1/permissions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ permissionIds: [1, 2, 3] });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
      expect(res.body.message).toBe('权限更新成功');
    });

    it('should return 400 for non-existent role', async () => {
      mockModels.Role.findByPk.mockResolvedValue(null);

      const res = await request(app)
        .put('/api/admin/roles/999/permissions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ permissionIds: [1] });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(6011);
      expect(res.body.message).toBe('角色不存在');
    });

    it('should return 403 for non-admin user', async () => {
      const res = await request(app)
        .put('/api/admin/roles/1/permissions')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ permissionIds: [1] });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(3001);
    });
  });

  describe('Permission denied for non-admin users', () => {
    it('should deny access to GET /api/admin/users', async () => {
      const res = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(3001);
    });

    it('should deny access to PUT /api/admin/users/:id/status', async () => {
      const res = await request(app)
        .put('/api/admin/users/1/status')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 0 });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(3001);
    });

    it('should deny access to GET /api/admin/roles', async () => {
      const res = await request(app)
        .get('/api/admin/roles')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe(3001);
    });
  });
});
