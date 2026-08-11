jest.mock('../../../src/modules/social/models', () => ({
  Friendship: { findByPk: jest.fn(), findOne: jest.fn(), findAll: jest.fn(), create: jest.fn() },
  PetVisit: { create: jest.fn(), findAll: jest.fn() },
}));

jest.mock('../../../src/models', () => ({
  Pet: { findOne: jest.fn(), findByPk: jest.fn() },
  User: {},
}));

jest.mock('../../../src/config/database', () => ({
  sequelize: {
    transaction: jest.fn().mockResolvedValue({
      commit: jest.fn(),
      rollback: jest.fn(),
      LOCK: { UPDATE: 'UPDATE' },
    }),
  },
}));

jest.mock('../../../src/utils/logger', () => ({
  logInfo: jest.fn(),
  logError: jest.fn(),
}));

jest.mock('../../../src/modules/shop/services/inventory.service', () => ({
  consumeStock: jest.fn(),
}));

jest.mock('../../../src/modules/pet-game/services/job.service', () => ({
  startWork: jest.fn(),
}));

const friendService = require('../../../src/modules/social/services/friend.service');
const { Friendship, PetVisit } = require('../../../src/modules/social/models');
const { Pet } = require('../../../src/models');

describe('FriendService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('sendRequest', () => {
    it('should throw 7401 if adding self', async () => {
      await expect(friendService.sendRequest(1, 1)).rejects.toMatchObject({ code: 7401 });
    });

    it('should throw 7402 if already friends', async () => {
      Friendship.findOne.mockResolvedValue({ status: 'active' });
      await expect(friendService.sendRequest(1, 2)).rejects.toMatchObject({ code: 7402 });
    });

    it('should create pending request', async () => {
      Friendship.findOne.mockResolvedValue(null);
      Friendship.create.mockResolvedValue({ id: 1, status: 'pending' });
      const result = await friendService.sendRequest(1, 2);
      expect(result.status).toBe('pending');
    });
  });

  describe('acceptRequest', () => {
    it('should throw 7405 if not found', async () => {
      Friendship.findByPk.mockResolvedValue(null);
      await expect(friendService.acceptRequest(1, 1)).rejects.toMatchObject({ code: 7405 });
    });

    it('should throw 7406 if not the target', async () => {
      Friendship.findByPk.mockResolvedValue({ userBId: 2, status: 'pending' });
      await expect(friendService.acceptRequest(1, 1)).rejects.toMatchObject({ code: 7406 });
    });

    it('should accept request', async () => {
      const friendship = { userBId: 1, status: 'pending', update: jest.fn() };
      Friendship.findByPk.mockResolvedValue(friendship);
      const result = await friendService.acceptRequest(1, 1);
      expect(result.friendship).toBeDefined();
    });
  });

  describe('visit', () => {
    it('should throw 7107 if visitor pet not found', async () => {
      Pet.findOne.mockResolvedValue(null);
      await expect(friendService.visit(1, 1, 2)).rejects.toMatchObject({ code: 7107 });
    });

    it('should throw 7408 if not friends', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, userId: 1 });
      Pet.findByPk.mockResolvedValue({ id: 2, userId: 2 });
      Friendship.findOne.mockResolvedValue(null);
      await expect(friendService.visit(1, 1, 2)).rejects.toMatchObject({ code: 7408 });
    });

    it('should create visit and increase intimacy', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, userId: 1 });
      Pet.findByPk.mockResolvedValue({ id: 2, userId: 2 });
      Friendship.findOne.mockResolvedValue({
        intimacy: 10,
        update: jest.fn().mockResolvedValue(),
      });
      PetVisit.create.mockResolvedValue({ id: 1 });

      const result = await friendService.visit(1, 1, 2);
      expect(result.intimacy).toBe(11);
    });
  });

  describe('hireForJob', () => {
    it('should throw 7409 if intimacy < 50', async () => {
      Pet.findByPk.mockResolvedValueOnce({ id: 2, userId: 2 });
      Pet.findByPk.mockResolvedValueOnce({ id: 2, userId: 2 });
      Friendship.findOne.mockResolvedValue({ intimacy: 30 });
      await expect(friendService.hireForJob(1, 1, 2, 1)).rejects.toMatchObject({ code: 7409 });
    });
  });
});
