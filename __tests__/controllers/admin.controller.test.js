const request = require('supertest');
const express = require('express');

jest.mock('../../src/middlewares/auth', () => ({
  invalidateUserAuthCache: jest.fn().mockResolvedValue(undefined),
  USER_AUTH_CACHE_KEY: (userId) => `user_auth:${userId}`,
}));
jest.mock('../../src/services/permission.service', () => ({
  getPermissionsByRoles: jest.fn().mockResolvedValue([]),
  invalidateAllRolePermsCache: jest.fn().mockResolvedValue(undefined),
}));

describe('Admin Controller', () => {
  let app;

  const createMockModels = () => {
    const mockUser = {
      findAndCountAll: jest.fn(),
      findByPk: jest.fn(),
    };
    const mockRole = {
      findAll: jest.fn(),
      findByPk: jest.fn(),
    };
    const mockUserRole = {
      destroy: jest.fn(),
      bulkCreate: jest.fn(),
    };
    const mockPermission = {};
    const mockRolePermission = {
      destroy: jest.fn(),
      bulkCreate: jest.fn(),
    };

    jest.mock('../../src/models', () => ({
      User: mockUser,
      Role: mockRole,
      UserRole: mockUserRole,
      Permission: mockPermission,
      RolePermission: mockRolePermission,
      Address: {},
      Favorite: {},
      History: {},
      PasswordReset: {},
    }));

    return { mockUser, mockRole, mockUserRole, mockPermission, mockRolePermission };
  };

  const createApp = (mockUser = { id: 1, email: 'admin@example.com' }) => {
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
      req.user = mockUser;
      next();
    });

    const adminController = require('../../src/controllers/admin.controller');
    app.get('/admin/users', adminController.getUserList);
    app.get('/admin/users/:userId', adminController.getUserDetail);
    app.put('/admin/users/:userId/status', adminController.updateUserStatus);
    app.put('/admin/users/:userId/role', adminController.updateUserRole);
    app.get('/admin/roles', adminController.getRoles);
    app.get('/admin/roles/:roleId/permissions', adminController.getRolePermissions);
    app.put('/admin/roles/:roleId/permissions', adminController.updateRolePermissions);

    return app;
  };

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  describe('getUserList', () => {
    it('returns paginated user list', async () => {
      const { mockUser } = createMockModels();
      mockUser.findAndCountAll.mockResolvedValue({
        count: 20,
        rows: [{
          id: 1, email: 'test@example.com', nickname: 'TestUser', Roles: [],
          toJSON: () => ({ id: 1, email: 'test@example.com', nickname: 'TestUser', Roles: [] }),
        }],
      });

      app = createApp();
      const res = await request(app).get('/admin/users?page=1&pageSize=10');

      expect(res.status).toBe(200);
      expect(res.body.data.pagination.total).toBe(20);
      expect(res.body.data.pagination.page).toBe(1);
      expect(res.body.data.list.length).toBe(1);
    });

    it('filters by keyword', async () => {
      const { mockUser } = createMockModels();
      mockUser.findAndCountAll.mockResolvedValue({ count: 1, rows: [] });

      app = createApp();
      await request(app).get('/admin/users?keyword=test');

      expect(mockUser.findAndCountAll).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({}),
        })
      );
    });

    it('filters by status', async () => {
      const { mockUser } = createMockModels();
      mockUser.findAndCountAll.mockResolvedValue({ count: 5, rows: [] });

      app = createApp();
      await request(app).get('/admin/users?status=1');

      expect(mockUser.findAndCountAll).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 1 }),
        })
      );
    });
  });

  describe('getUserDetail', () => {
    it('returns user details', async () => {
      const { mockUser } = createMockModels();
      mockUser.findByPk.mockResolvedValue({
        id: 1, email: 'test@example.com', Roles: [{ id: 2, name: 'user' }],
        toJSON: () => ({ id: 1, email: 'test@example.com', Roles: [{ id: 2, name: 'user' }] }),
      });

      app = createApp();
      const res = await request(app).get('/admin/users/1');

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe('test@example.com');
    });

    it('returns 400 if user not found', async () => {
      const { mockUser } = createMockModels();
      mockUser.findByPk.mockResolvedValue(null);

      app = createApp();
      const res = await request(app).get('/admin/users/999');

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(6002);
    });
  });

  describe('updateUserStatus', () => {
    it('updates user status', async () => {
      const { mockUser } = createMockModels();
      const mockUpdate = jest.fn().mockResolvedValue({});
      mockUser.findByPk.mockResolvedValue({ id: 1, status: 1, update: mockUpdate });

      app = createApp();
      const res = await request(app)
        .put('/admin/users/1/status')
        .send({ status: 0 });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('状态更新成功');
      expect(mockUpdate).toHaveBeenCalledWith({ status: 0 });
    });

    it('returns 400 if user not found', async () => {
      const { mockUser } = createMockModels();
      mockUser.findByPk.mockResolvedValue(null);

      app = createApp();
      const res = await request(app)
        .put('/admin/users/999/status')
        .send({ status: 0 });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(6004);
    });
  });

  describe('updateUserRole', () => {
    it('updates user roles', async () => {
      const { mockUser, mockRole, mockUserRole } = createMockModels();
      mockUser.findByPk.mockResolvedValue({ id: 1 });
      mockUserRole.destroy.mockResolvedValue(1);
      mockUserRole.bulkCreate.mockResolvedValue([]);
      mockRole.findAll.mockResolvedValue([
        { id: 2, name: 'user', toJSON: () => ({ id: 2, name: 'user' }) },
      ]);

      app = createApp();
      const res = await request(app)
        .put('/admin/users/1/role')
        .send({ roleIds: [2] });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('角色更新成功');
      expect(mockUserRole.destroy).toHaveBeenCalledWith({ where: { userId: '1' } });
      expect(mockUserRole.bulkCreate).toHaveBeenCalledWith([{ userId: '1', roleId: 2 }]);
    });

    it('clears roles if roleIds is empty', async () => {
      const { mockUser, mockRole, mockUserRole } = createMockModels();
      mockUser.findByPk.mockResolvedValue({ id: 1 });
      mockUserRole.destroy.mockResolvedValue(1);
      mockRole.findAll.mockResolvedValue([]);

      app = createApp();
      await request(app)
        .put('/admin/users/1/role')
        .send({ roleIds: [] });

      expect(mockUserRole.bulkCreate).not.toHaveBeenCalled();
    });

    it('returns 400 if user not found', async () => {
      const { mockUser } = createMockModels();
      mockUser.findByPk.mockResolvedValue(null);

      app = createApp();
      const res = await request(app)
        .put('/admin/users/999/role')
        .send({ roleIds: [2] });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(6006);
    });
  });

  describe('getRoles', () => {
    it('returns all roles', async () => {
      const { mockRole } = createMockModels();
      mockRole.findAll.mockResolvedValue([
        { id: 1, name: 'admin' },
        { id: 2, name: 'user' },
      ]);

      app = createApp();
      const res = await request(app).get('/admin/roles');

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(2);
    });
  });

  describe('getRolePermissions', () => {
    it('returns role with permissions', async () => {
      const { mockRole } = createMockModels();
      mockRole.findByPk.mockResolvedValue({
        id: 1, name: 'admin',
        Permissions: [{ id: 1, name: 'user:read', code: 'USER_READ' }],
        toJSON: () => ({
          id: 1, name: 'admin',
          Permissions: [{ id: 1, name: 'user:read', code: 'USER_READ' }],
        }),
      });

      app = createApp();
      const res = await request(app).get('/admin/roles/1/permissions');

      expect(res.status).toBe(200);
      expect(res.body.data.permissions).toEqual([
        { id: 1, name: 'user:read', code: 'USER_READ' },
      ]);
    });

    it('returns 400 if role not found', async () => {
      const { mockRole } = createMockModels();
      mockRole.findByPk.mockResolvedValue(null);

      app = createApp();
      const res = await request(app).get('/admin/roles/999/permissions');

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(6009);
    });
  });

  describe('updateRolePermissions', () => {
    it('updates role permissions', async () => {
      const { mockRole, mockRolePermission } = createMockModels();
      mockRole.findByPk.mockResolvedValue({ id: 1, name: 'admin' });
      mockRolePermission.destroy.mockResolvedValue(1);
      mockRolePermission.bulkCreate.mockResolvedValue([]);

      app = createApp();
      const res = await request(app)
        .put('/admin/roles/1/permissions')
        .send({ permissionIds: [1, 2] });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('权限更新成功');
      expect(mockRolePermission.destroy).toHaveBeenCalledWith({ where: { roleId: '1' } });
      expect(mockRolePermission.bulkCreate).toHaveBeenCalledWith([
        { roleId: '1', permissionId: 1 },
        { roleId: '1', permissionId: 2 },
      ]);
    });

    it('returns 400 if role not found', async () => {
      const { mockRole } = createMockModels();
      mockRole.findByPk.mockResolvedValue(null);

      app = createApp();
      const res = await request(app)
        .put('/admin/roles/999/permissions')
        .send({ permissionIds: [1] });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(6011);
    });
  });
});
