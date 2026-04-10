const { requirePermission, requireRole } = require('../../src/middlewares/permission');
const { getPermissionsByRoles } = require('../../src/services/permission.service');
const { error } = require('../../src/utils/response');

jest.mock('../../src/services/permission.service');
jest.mock('../../src/utils/response', () => ({
  error: jest.fn((res, code, message, status) => {
    res.status(status).json({ code, message, data: null });
  }),
}));

describe('permission middleware', () => {
  let res, next;

  beforeEach(() => {
    jest.clearAllMocks();
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  describe('requirePermission', () => {
    it('returns 401 when req.user is not set', async () => {
      const req = {};
      const middleware = requirePermission('user:view');
      await middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('allows access when user has admin role', async () => {
      const req = { user: { roles: ['admin'] } };
      const middleware = requirePermission('user:delete');
      await middleware(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(getPermissionsByRoles).not.toHaveBeenCalled();
    });

    it('allows access when user has required permission', async () => {
      getPermissionsByRoles.mockResolvedValue(['user:view', 'user:edit']);
      const req = { user: { roles: ['editor'] } };
      const middleware = requirePermission('user:view');
      await middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    it('returns 403 when user lacks required permission', async () => {
      getPermissionsByRoles.mockResolvedValue(['user:view']);
      const req = { user: { roles: ['viewer'] } };
      const middleware = requirePermission('user:delete');
      await middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        code: 3001,
        message: '没有权限访问此资源',
        data: null,
      });
    });

    it('checks intersection with multiple permissions', async () => {
      getPermissionsByRoles.mockResolvedValue(['user:edit', 'order:view']);
      const req = { user: { roles: ['staff'] } };
      const middleware = requirePermission('user:delete', 'order:view');
      await middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('requireRole', () => {
    it('returns 401 when req.user is not set', () => {
      const req = {};
      const middleware = requireRole('admin');
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('allows access when user has required role', () => {
      const req = { user: { roles: ['admin', 'user'] } };
      const middleware = requireRole('admin');
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    it('returns 403 when user lacks required role', () => {
      const req = { user: { roles: ['user'] } };
      const middleware = requireRole('admin');
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('allows access when user has any of the required roles', () => {
      const req = { user: { roles: ['seller'] } };
      const middleware = requireRole('admin', 'seller');
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });
  });
});
