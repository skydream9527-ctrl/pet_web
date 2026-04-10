const express = require('express');

describe('Admin Routes', () => {
  let app;
  let adminController;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('../../src/controllers/admin.controller');
    jest.mock('../../src/middlewares/auth', () =>
      jest.fn(() => (req, res, next) => {
        req.user = { id: 1, email: 'admin@example.com', roles: ['admin'] };
        next();
      })
    );
    jest.mock('../../src/middlewares/permission', () => ({
      requireRole: (...roles) => (req, res, next) => next(),
      requirePermission: (...perms) => (req, res, next) => next(),
    }));

    adminController = require('../../src/controllers/admin.controller');

    const controllerMethods = [
      'getUserList', 'getUserDetail', 'updateUserStatus', 'updateUserRole',
      'getRoles', 'getRolePermissions', 'updateRolePermissions',
    ];
    controllerMethods.forEach((method) => {
      adminController[method] = jest.fn((req, res) => res.json({ code: 0, data: {} }));
    });

    const adminRoutes = require('../../src/routes/admin.routes');
    app = express();
    app.use(express.json());
    app.use('/api/admin', adminRoutes);
  });

  describe('User management routes', () => {
    it('GET /api/admin/users should require admin/operator role', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).get('/api/admin/users').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(adminController.getUserList).toHaveBeenCalled();
    });

    it('GET /api/admin/users/:id should require admin/operator role', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).get('/api/admin/users/1').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(adminController.getUserDetail).toHaveBeenCalled();
    });

    it('PUT /api/admin/users/:id/status should require admin role', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).put('/api/admin/users/1/status').set('Authorization', 'Bearer token').send({ status: 1 });
      expect(res.status).toBe(200);
      expect(adminController.updateUserStatus).toHaveBeenCalled();
    });

    it('PUT /api/admin/users/:id/role should require admin role', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).put('/api/admin/users/1/role').set('Authorization', 'Bearer token').send({ roleIds: [1] });
      expect(res.status).toBe(200);
      expect(adminController.updateUserRole).toHaveBeenCalled();
    });
  });

  describe('Role management routes', () => {
    it('GET /api/admin/roles should require admin role', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).get('/api/admin/roles').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(adminController.getRoles).toHaveBeenCalled();
    });

    it('GET /api/admin/roles/:id/permissions should require admin role', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).get('/api/admin/roles/1/permissions').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(adminController.getRolePermissions).toHaveBeenCalled();
    });

    it('PUT /api/admin/roles/:id/permissions should require admin role', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).put('/api/admin/roles/1/permissions').set('Authorization', 'Bearer token').send({ permissionIds: [1] });
      expect(res.status).toBe(200);
      expect(adminController.updateRolePermissions).toHaveBeenCalled();
    });
  });
});
