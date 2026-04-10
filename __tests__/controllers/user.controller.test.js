const request = require('supertest');
const express = require('express');

jest.mock('../../src/services/user.service');
jest.mock('../../src/config/redis');

describe('User Controller', () => {
  let app;
  let userService;

  const createApp = (mockUser = { id: 1, email: 'test@example.com' }) => {
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
      req.user = mockUser;
      next();
    });

    const userController = require('../../src/controllers/user.controller');
    app.get('/user/profile', userController.getProfile);
    app.put('/user/profile', userController.updateProfile);
    app.put('/user/password', userController.updatePassword);
    app.delete('/user/account', userController.deleteAccount);
    app.get('/user/addresses', userController.getAddresses);
    app.post('/user/addresses', userController.createAddress);
    app.put('/user/addresses/:addressId', userController.updateAddress);
    app.delete('/user/addresses/:addressId', userController.deleteAddress);
    app.put('/user/addresses/:addressId/default', userController.setDefaultAddress);
    app.get('/user/favorites', userController.getFavorites);
    app.post('/user/favorites', userController.addFavorite);
    app.delete('/user/favorites/:productId', userController.removeFavorite);
    app.get('/user/history', userController.getHistory);
    app.delete('/user/history', userController.clearHistory);

    return app;
  };

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    userService = require('../../src/services/user.service');
  });

  describe('getProfile', () => {
    it('returns 200 with user profile', async () => {
      userService.getProfile.mockResolvedValue({ id: 1, email: 'test@example.com', nickname: 'TestUser' });

      app = createApp();
      const res = await request(app).get('/user/profile');

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe('test@example.com');
      expect(userService.getProfile).toHaveBeenCalledWith(1);
    });

    it('returns error if user not found', async () => {
      userService.getProfile.mockRejectedValue(new Error('用户不存在'));

      app = createApp();
      const res = await request(app).get('/user/profile');

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(5001);
    });
  });

  describe('updateProfile', () => {
    it('returns 200 on successful update', async () => {
      userService.updateProfile.mockResolvedValue({ id: 1, nickname: 'NewName' });

      app = createApp();
      const res = await request(app)
        .put('/user/profile')
        .send({ nickname: 'NewName' });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('更新成功');
      expect(userService.updateProfile).toHaveBeenCalledWith(1, { nickname: 'NewName' });
    });
  });

  describe('updatePassword', () => {
    it('returns 200 on successful password update', async () => {
      userService.updatePassword.mockResolvedValue({ id: 1 });

      app = createApp();
      const res = await request(app)
        .put('/user/password')
        .send({ oldPassword: 'oldpass', newPassword: 'newpass123' });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('密码更新成功');
      expect(userService.updatePassword).toHaveBeenCalledWith(1, 'oldpass', 'newpass123');
    });

    it('returns error on wrong old password', async () => {
      userService.updatePassword.mockRejectedValue(new Error('原密码错误'));

      app = createApp();
      const res = await request(app)
        .put('/user/password')
        .send({ oldPassword: 'wrong', newPassword: 'newpass123' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe(5003);
    });
  });

  describe('deleteAccount', () => {
    it('returns 200 on successful deletion', async () => {
      userService.deleteAccount.mockResolvedValue({ message: '账号已注销' });

      app = createApp();
      const res = await request(app).delete('/user/account');

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('账号已注销');
    });
  });

  describe('getAddresses', () => {
    it('returns 200 with addresses list', async () => {
      const mockAddresses = [{ id: 1, name: 'Test', isDefault: true }];
      userService.getAddresses.mockResolvedValue(mockAddresses);

      app = createApp();
      const res = await request(app).get('/user/addresses');

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(mockAddresses);
    });
  });

  describe('createAddress', () => {
    it('returns 201 on successful address creation', async () => {
      const mockAddress = { id: 1, name: 'Test', phone: '13800138000', isDefault: false };
      userService.createAddress.mockResolvedValue(mockAddress);

      app = createApp();
      const res = await request(app)
        .post('/user/addresses')
        .send({ name: 'Test', phone: '13800138000', province: 'P', city: 'C', district: 'D', address: 'A' });

      expect(res.status).toBe(201);
      expect(res.body.message).toBe('地址创建成功');
      expect(userService.createAddress).toHaveBeenCalledWith(1, expect.any(Object));
    });
  });

  describe('updateAddress', () => {
    it('returns 200 on successful address update', async () => {
      userService.updateAddress.mockResolvedValue({ id: 1, name: 'Updated' });

      app = createApp();
      const res = await request(app)
        .put('/user/addresses/1')
        .send({ name: 'Updated' });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('更新成功');
      expect(userService.updateAddress).toHaveBeenCalledWith(1, '1', { name: 'Updated' });
    });
  });

  describe('deleteAddress', () => {
    it('returns 200 on successful address deletion', async () => {
      userService.deleteAddress.mockResolvedValue({ message: '地址已删除' });

      app = createApp();
      const res = await request(app).delete('/user/addresses/1');

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('地址已删除');
    });
  });

  describe('setDefaultAddress', () => {
    it('returns 200 on successful default setting', async () => {
      userService.setDefaultAddress.mockResolvedValue({ id: 1, isDefault: true });

      app = createApp();
      const res = await request(app).put('/user/addresses/1/default');

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('设置成功');
    });
  });

  describe('getFavorites', () => {
    it('returns 200 with favorites list', async () => {
      const mockFavorites = [{ id: 1, productId: 10 }];
      userService.getFavorites.mockResolvedValue(mockFavorites);

      app = createApp();
      const res = await request(app).get('/user/favorites');

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(mockFavorites);
    });
  });

  describe('addFavorite', () => {
    it('returns 201 on successful favorite addition', async () => {
      userService.addFavorite.mockResolvedValue({ favorite: { id: 1 }, isNew: true });

      app = createApp();
      const res = await request(app)
        .post('/user/favorites')
        .send({ productId: 10 });

      expect(res.status).toBe(201);
      expect(res.body.message).toBe('收藏成功');
      expect(userService.addFavorite).toHaveBeenCalledWith(1, 10);
    });
  });

  describe('removeFavorite', () => {
    it('returns 200 on successful favorite removal', async () => {
      userService.removeFavorite.mockResolvedValue({ message: '已取消收藏' });

      app = createApp();
      const res = await request(app).delete('/user/favorites/10');

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('已取消收藏');
    });
  });

  describe('getHistory', () => {
    it('returns 200 with history list', async () => {
      const mockHistory = [{ id: 1, productId: 10 }];
      userService.getHistory.mockResolvedValue(mockHistory);

      app = createApp();
      const res = await request(app).get('/user/history');

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(mockHistory);
    });
  });

  describe('clearHistory', () => {
    it('returns 200 on successful history clearing', async () => {
      userService.clearHistory.mockResolvedValue(5);

      app = createApp();
      const res = await request(app).delete('/user/history');

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('历史记录已清空');
      expect(res.body.data.count).toBe(5);
    });
  });
});
