const { comparePassword, hashPassword } = require('../../src/utils/bcrypt');
const { getClient } = require('../../src/config/redis');

jest.mock('../../src/utils/bcrypt');
jest.mock('../../src/config/redis');
jest.mock('../../src/middlewares/auth', () => ({
  invalidateUserAuthCache: jest.fn().mockResolvedValue(undefined),
  USER_AUTH_CACHE_KEY: (userId) => `user_auth:${userId}`,
}));

describe('User Service', () => {
  let userService;
  let User, Address, Favorite, History;

  const mockRedisClient = {
    set: jest.fn().mockResolvedValue('OK'),
    get: jest.fn().mockResolvedValue('mock-refresh-token'),
    del: jest.fn().mockResolvedValue(1),
  };

  beforeEach(() => {
    jest.resetAllMocks();

    jest.mock('../../src/models', () => ({
      User: { findByPk: jest.fn() },
      Address: { findAll: jest.fn(), count: jest.fn(), update: jest.fn(), create: jest.fn(), findOne: jest.fn() },
      Favorite: { findAll: jest.fn(), findOrCreate: jest.fn(), destroy: jest.fn() },
      History: { findAll: jest.fn(), destroy: jest.fn(), create: jest.fn() },
      Role: {},
      UserRole: {},
      PasswordReset: {},
    }));

    getClient.mockReturnValue(mockRedisClient);
    hashPassword.mockResolvedValue('$2b$10$hashedpassword');
    comparePassword.mockResolvedValue(true);

    const models = require('../../src/models');
    User = models.User;
    Address = models.Address;
    Favorite = models.Favorite;
    History = models.History;
    userService = require('../../src/services/user.service');
  });

  describe('updateProfile', () => {
    it('throws error if user not found', async () => {
      User.findByPk.mockResolvedValue(null);

      await expect(userService.updateProfile(999, { nickname: 'NewName' })).rejects.toThrow('用户不存在');
    });

    it('updates user data and returns profile', async () => {
      const mockUser = {
        id: 1, email: 'test@example.com', nickname: 'OldName',
        update: jest.fn().mockResolvedValue({}),
        toJSON: () => ({ id: 1, email: 'test@example.com', nickname: 'NewName', password: 'hashed' }),
      };
      User.findByPk.mockResolvedValue(mockUser);

      const result = await userService.updateProfile(1, { nickname: 'NewName' });

      expect(mockUser.update).toHaveBeenCalledWith({ nickname: 'NewName' });
      expect(result.password).toBeUndefined();
      expect(result.nickname).toBe('NewName');
    });
  });

  describe('updatePassword', () => {
    it('throws error if user not found', async () => {
      User.findByPk.mockResolvedValue(null);

      await expect(userService.updatePassword(999, 'oldpass', 'newpass')).rejects.toThrow('用户不存在');
    });

    it('throws error if old password is incorrect', async () => {
      comparePassword.mockResolvedValue(false);
      User.findByPk.mockResolvedValue({ id: 1, password: 'hashed' });

      await expect(userService.updatePassword(1, 'wrongpass', 'newpass')).rejects.toThrow('原密码错误');
    });

    it('hashes new password and updates user', async () => {
      const mockUser = {
        id: 1, password: 'hashed',
        update: jest.fn().mockResolvedValue({}),
        toJSON: () => ({ id: 1, password: '$2b$10$hashedpassword' }),
      };
      User.findByPk.mockResolvedValue(mockUser);

      await userService.updatePassword(1, 'oldpass', 'newpass');

      expect(hashPassword).toHaveBeenCalledWith('newpass');
      expect(mockUser.update).toHaveBeenCalledWith({ password: '$2b$10$hashedpassword', passwordChangedAt: expect.any(Date) });
    });

    it('deletes refresh tokens from Redis', async () => {
      const mockUser = {
        id: 1, password: 'hashed',
        update: jest.fn().mockResolvedValue({}),
        toJSON: () => ({ id: 1 }),
      };
      User.findByPk.mockResolvedValue(mockUser);

      await userService.updatePassword(1, 'oldpass', 'newpass');

      expect(mockRedisClient.del).toHaveBeenCalledWith('refresh_token:1');
    });
  });

  describe('getProfile', () => {
    it('throws error if user not found', async () => {
      User.findByPk.mockResolvedValue(null);

      await expect(userService.getProfile(999)).rejects.toThrow('用户不存在');
    });

    it('returns user excluding password', async () => {
      User.findByPk.mockResolvedValue({
        id: 1, email: 'test@example.com', nickname: 'TestUser',
        toJSON: () => ({ id: 1, email: 'test@example.com', nickname: 'TestUser' }),
      });

      const result = await userService.getProfile(1);

      expect(User.findByPk).toHaveBeenCalledWith(1, { attributes: { exclude: ['password'] } });
      expect(result.password).toBeUndefined();
    });
  });

  describe('deleteAccount', () => {
    it('throws error if user not found', async () => {
      User.findByPk.mockResolvedValue(null);

      await expect(userService.deleteAccount(999)).rejects.toThrow('用户不存在');
    });

    it('sets user status to 0', async () => {
      const mockUser = { id: 1, status: 1, update: jest.fn().mockResolvedValue({}) };
      User.findByPk.mockResolvedValue(mockUser);

      const result = await userService.deleteAccount(1);

      expect(mockUser.update).toHaveBeenCalledWith({ status: 0 });
      expect(result.message).toBe('账号已注销');
    });

    it('deletes refresh tokens from Redis', async () => {
      const mockUser = { id: 1, status: 1, update: jest.fn().mockResolvedValue({}) };
      User.findByPk.mockResolvedValue(mockUser);

      await userService.deleteAccount(1);

      expect(mockRedisClient.del).toHaveBeenCalledWith('refresh_token:1');
    });
  });

  describe('getAddresses', () => {
    it('returns addresses ordered by isDefault DESC', async () => {
      const mockAddresses = [{ id: 1, isDefault: true }, { id: 2, isDefault: false }];
      Address.findAll.mockResolvedValue(mockAddresses);

      const result = await userService.getAddresses(1);

      expect(Address.findAll).toHaveBeenCalledWith({
        where: { userId: 1 },
        order: [['isDefault', 'DESC'], ['createdAt', 'DESC']],
      });
      expect(result).toEqual(mockAddresses);
    });
  });

  describe('createAddress', () => {
    it('throws error if address count reaches 10', async () => {
      Address.count.mockResolvedValue(10);

      await expect(
        userService.createAddress(1, { name: 'Test', phone: '123', province: 'P', city: 'C', district: 'D', address: 'A' })
      ).rejects.toThrow('最多只能添加10个地址');
    });

    it('sets all other addresses to non-default if new is default', async () => {
      Address.count.mockResolvedValue(2);
      Address.update.mockResolvedValue([1]);
      Address.create.mockResolvedValue({ id: 3, isDefault: true });

      await userService.createAddress(1, {
        name: 'Test', phone: '123', province: 'P', city: 'C', district: 'D', address: 'A', isDefault: true,
      });

      expect(Address.update).toHaveBeenCalledWith({ isDefault: false }, { where: { userId: 1 } });
    });

    it('creates address with userId', async () => {
      Address.count.mockResolvedValue(2);
      Address.create.mockResolvedValue({ id: 3 });

      await userService.createAddress(1, {
        name: 'Test', phone: '123', province: 'P', city: 'C', district: 'D', address: 'A',
      });

      expect(Address.create).toHaveBeenCalledWith({
        userId: 1, name: 'Test', phone: '123', province: 'P', city: 'C', district: 'D', address: 'A',
      });
    });
  });

  describe('updateAddress', () => {
    it('throws error if address not found', async () => {
      Address.findOne.mockResolvedValue(null);

      await expect(userService.updateAddress(1, 999, { name: 'New' })).rejects.toThrow('地址不存在');
    });

    it('updates address', async () => {
      const mockAddress = { id: 1, userId: 1, name: 'Old', update: jest.fn().mockResolvedValue({}) };
      Address.findOne.mockResolvedValue(mockAddress);

      await userService.updateAddress(1, 1, { name: 'New' });

      expect(mockAddress.update).toHaveBeenCalledWith({ name: 'New' });
    });
  });

  describe('deleteAddress', () => {
    it('throws error if address not found', async () => {
      Address.findOne.mockResolvedValue(null);

      await expect(userService.deleteAddress(1, 999)).rejects.toThrow('地址不存在');
    });

    it('destroys address', async () => {
      const mockAddress = { id: 1, userId: 1, destroy: jest.fn().mockResolvedValue({}) };
      Address.findOne.mockResolvedValue(mockAddress);

      const result = await userService.deleteAddress(1, 1);

      expect(mockAddress.destroy).toHaveBeenCalled();
      expect(result.message).toBe('地址已删除');
    });
  });

  describe('setDefaultAddress', () => {
    it('throws error if address not found', async () => {
      Address.findOne.mockResolvedValue(null);

      await expect(userService.setDefaultAddress(1, 999)).rejects.toThrow('地址不存在');
    });

    it('sets all other addresses to non-default', async () => {
      const mockAddress = { id: 1, userId: 1, update: jest.fn().mockResolvedValue({}) };
      Address.findOne.mockResolvedValue(mockAddress);
      Address.update.mockResolvedValue([1]);

      await userService.setDefaultAddress(1, 1);

      expect(Address.update).toHaveBeenCalledWith({ isDefault: false }, { where: { userId: 1 } });
    });

    it('sets target address to default', async () => {
      const mockAddress = { id: 1, userId: 1, update: jest.fn().mockResolvedValue({}) };
      Address.findOne.mockResolvedValue(mockAddress);
      Address.update.mockResolvedValue([1]);

      await userService.setDefaultAddress(1, 1);

      expect(mockAddress.update).toHaveBeenCalledWith({ isDefault: true });
    });
  });

  describe('getFavorites', () => {
    it('returns favorites ordered by createdAt DESC', async () => {
      const mockFavorites = [{ id: 1, productId: 10 }, { id: 2, productId: 20 }];
      Favorite.findAll.mockResolvedValue(mockFavorites);

      const result = await userService.getFavorites(1);

      expect(Favorite.findAll).toHaveBeenCalledWith({
        where: { userId: 1 },
        order: [['createdAt', 'DESC']],
      });
      expect(result).toEqual(mockFavorites);
    });
  });

  describe('addFavorite', () => {
    it('finds existing favorite and returns isNew=false', async () => {
      const existingFavorite = { id: 1, userId: 1, productId: 10 };
      Favorite.findOrCreate.mockResolvedValue([existingFavorite, false]);

      const result = await userService.addFavorite(1, 10);

      expect(result.favorite).toEqual(existingFavorite);
      expect(result.isNew).toBe(false);
    });

    it('creates new favorite and returns isNew=true', async () => {
      const newFavorite = { id: 2, userId: 1, productId: 10 };
      Favorite.findOrCreate.mockResolvedValue([newFavorite, true]);

      const result = await userService.addFavorite(1, 10);

      expect(result.isNew).toBe(true);
    });
  });

  describe('removeFavorite', () => {
    it('throws error if favorite not found', async () => {
      Favorite.destroy.mockResolvedValue(0);

      await expect(userService.removeFavorite(1, 10)).rejects.toThrow('收藏不存在');
    });

    it('destroys favorite', async () => {
      Favorite.destroy.mockResolvedValue(1);

      const result = await userService.removeFavorite(1, 10);

      expect(Favorite.destroy).toHaveBeenCalledWith({ where: { userId: 1, productId: 10 } });
      expect(result.message).toBe('已取消收藏');
    });
  });

  describe('getHistory', () => {
    it('returns history ordered by viewedAt DESC with limit 50', async () => {
      const mockHistory = [{ id: 1, productId: 10 }];
      History.findAll.mockResolvedValue(mockHistory);

      const result = await userService.getHistory(1);

      expect(History.findAll).toHaveBeenCalledWith({
        where: { userId: 1 },
        order: [['viewedAt', 'DESC']],
        limit: 50,
      });
      expect(result).toEqual(mockHistory);
    });
  });

  describe('addHistory', () => {
    it('deletes existing entry for same product', async () => {
      History.destroy.mockResolvedValue(1);
      History.create.mockResolvedValue({ id: 1 });

      await userService.addHistory(1, 10);

      expect(History.destroy).toHaveBeenCalledWith({ where: { userId: 1, productId: 10 } });
    });

    it('creates new history entry', async () => {
      History.destroy.mockResolvedValue(0);
      History.create.mockResolvedValue({ id: 1, userId: 1, productId: 10 });

      const result = await userService.addHistory(1, 10);

      expect(History.create).toHaveBeenCalledWith({ userId: 1, productId: 10 });
      expect(result).toEqual({ id: 1, userId: 1, productId: 10 });
    });
  });

  describe('clearHistory', () => {
    it('destroys all history for user', async () => {
      History.destroy.mockResolvedValue(5);

      const result = await userService.clearHistory(1);

      expect(History.destroy).toHaveBeenCalledWith({ where: { userId: 1 } });
      expect(result).toBe(5);
    });
  });
});
