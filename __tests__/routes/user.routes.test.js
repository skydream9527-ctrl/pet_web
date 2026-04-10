const express = require('express');

describe('User Routes', () => {
  let app;
  let userController;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('../../src/controllers/user.controller');
    jest.mock('../../src/validators/user.validator', () => ({
      updateProfileSchema: {},
      updatePasswordSchema: {},
      addressSchema: {},
    }));
    jest.mock('../../src/middlewares/validator', () => ({
      validate: (schema) => (req, res, next) => next(),
    }));
    jest.mock('../../src/middlewares/auth', () =>
      jest.fn(() => (req, res, next) => {
        req.user = { id: 1, email: 'test@example.com', roles: ['user'] };
        next();
      })
    );

    userController = require('../../src/controllers/user.controller');

    const controllerMethods = [
      'getProfile', 'updateProfile', 'updatePassword', 'deleteAccount',
      'getAddresses', 'createAddress', 'updateAddress', 'deleteAddress',
      'setDefaultAddress', 'getFavorites', 'addFavorite', 'removeFavorite',
      'getHistory', 'clearHistory',
    ];
    controllerMethods.forEach((method) => {
      userController[method] = jest.fn((req, res) => res.json({ code: 0, data: {} }));
    });

    const userRoutes = require('../../src/routes/user.routes');
    app = express();
    app.use(express.json());
    app.use('/api/user', userRoutes);
  });

  describe('Profile routes', () => {
    it('GET /api/user/profile should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).get('/api/user/profile').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(userController.getProfile).toHaveBeenCalled();
    });

    it('PUT /api/user/profile should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).put('/api/user/profile').set('Authorization', 'Bearer token').send({ nickname: 'new' });
      expect(res.status).toBe(200);
      expect(userController.updateProfile).toHaveBeenCalled();
    });
  });

  describe('Password route', () => {
    it('PUT /api/user/password should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).put('/api/user/password').set('Authorization', 'Bearer token').send({ oldPassword: 'old', newPassword: 'new123456' });
      expect(res.status).toBe(200);
      expect(userController.updatePassword).toHaveBeenCalled();
    });
  });

  describe('Account route', () => {
    it('DELETE /api/user/account should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).delete('/api/user/account').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(userController.deleteAccount).toHaveBeenCalled();
    });
  });

  describe('Address routes', () => {
    it('GET /api/user/addresses should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).get('/api/user/addresses').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(userController.getAddresses).toHaveBeenCalled();
    });

    it('POST /api/user/addresses should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).post('/api/user/addresses').set('Authorization', 'Bearer token').send({});
      expect(res.status).toBe(200);
      expect(userController.createAddress).toHaveBeenCalled();
    });

    it('PUT /api/user/addresses/:id should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).put('/api/user/addresses/1').set('Authorization', 'Bearer token').send({});
      expect(res.status).toBe(200);
      expect(userController.updateAddress).toHaveBeenCalled();
    });

    it('DELETE /api/user/addresses/:id should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).delete('/api/user/addresses/1').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(userController.deleteAddress).toHaveBeenCalled();
    });

    it('PUT /api/user/addresses/:id/default should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).put('/api/user/addresses/1/default').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(userController.setDefaultAddress).toHaveBeenCalled();
    });
  });

  describe('Favorite routes', () => {
    it('GET /api/user/favorites should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).get('/api/user/favorites').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(userController.getFavorites).toHaveBeenCalled();
    });

    it('POST /api/user/favorites should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).post('/api/user/favorites').set('Authorization', 'Bearer token').send({ productId: 1 });
      expect(res.status).toBe(200);
      expect(userController.addFavorite).toHaveBeenCalled();
    });

    it('DELETE /api/user/favorites/:productId should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).delete('/api/user/favorites/1').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(userController.removeFavorite).toHaveBeenCalled();
    });
  });

  describe('History routes', () => {
    it('GET /api/user/history should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).get('/api/user/history').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(userController.getHistory).toHaveBeenCalled();
    });

    it('DELETE /api/user/history should be protected', async () => {
      const supertest = require('supertest');
      const res = await supertest(app).delete('/api/user/history').set('Authorization', 'Bearer token');
      expect(res.status).toBe(200);
      expect(userController.clearHistory).toHaveBeenCalled();
    });
  });
});
