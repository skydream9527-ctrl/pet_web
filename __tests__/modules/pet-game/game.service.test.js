jest.mock('../../../src/modules/pet-game/models', () => ({
  MiniGame: { findByPk: jest.fn(), findAll: jest.fn(), findOrCreate: jest.fn() },
  GameRecord: { findOne: jest.fn(), findAll: jest.fn(), create: jest.fn(), count: jest.fn() },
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

jest.mock('../../../src/modules/pet-game/services/level.service', () => ({
  addExp: jest.fn().mockResolvedValue({ leveledUp: false, newLevel: 1 }),
}));

jest.mock('../../../src/utils/logger', () => ({
  logInfo: jest.fn(),
  logError: jest.fn(),
}));

const gameService = require('../../../src/modules/pet-game/services/game.service');
const { MiniGame, GameRecord, Pet } = require('../../../src/modules/pet-game/models');
const levelService = require('../../../src/modules/pet-game/services/level.service');

describe('GameService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('getGameList', () => {
    it('should return filtered games', async () => {
      MiniGame.findAll.mockResolvedValue([{ id: 1 }]);
      const result = await gameService.getGameList({ type: 'race' });
      expect(result).toHaveLength(1);
    });
  });

  describe('startGame', () => {
    it('should throw 7107 if pet not found', async () => {
      Pet.findOne.mockResolvedValue(null);
      await expect(gameService.startGame(1, 1, 1)).rejects.toMatchObject({ code: 7107 });
    });

    it('should throw 7601 if game not found', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, level: 20, stamina: 50, satiety: 50 });
      MiniGame.findByPk.mockResolvedValue(null);
      await expect(gameService.startGame(1, 1, 1)).rejects.toMatchObject({ code: 7601 });
    });

    it('should throw 7105 if level insufficient', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, level: 5, stamina: 50, satiety: 50 });
      MiniGame.findByPk.mockResolvedValue({ id: 1, status: 1, requireLevel: 20 });
      await expect(gameService.startGame(1, 1, 1)).rejects.toMatchObject({ code: 7105 });
    });

    it('should throw 7104 if stamina insufficient', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, level: 20, stamina: 2, satiety: 50 });
      MiniGame.findByPk.mockResolvedValue({ id: 1, status: 1, requireLevel: 1, staminaCost: 10 });
      await expect(gameService.startGame(1, 1, 1)).rejects.toMatchObject({ code: 7104 });
    });

    it('should return game config with free play status', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, level: 20, stamina: 50, satiety: 50 });
      MiniGame.findByPk.mockResolvedValue({
        id: 1, status: 1, requireLevel: 1, staminaCost: 5, satietyCost: 5,
        dailyFreeLimit: 10,
      });
      GameRecord.count.mockResolvedValue(3);
      const result = await gameService.startGame(1, 1, 1);
      expect(result.isFreePlay).toBe(true);
      expect(result.remainingFreePlays).toBe(7);
    });

    it('should return isFreePlay=false when limit reached', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, level: 20, stamina: 50, satiety: 50 });
      MiniGame.findByPk.mockResolvedValue({
        id: 1, status: 1, requireLevel: 1, staminaCost: 5, satietyCost: 5,
        dailyFreeLimit: 1,
      });
      GameRecord.count.mockResolvedValue(1);
      const result = await gameService.startGame(1, 1, 1);
      expect(result.isFreePlay).toBe(false);
    });
  });

  describe('submitResult', () => {
    it('should give rewards on win', async () => {
      const pet = {
        id: 1, userId: 1, level: 20, stamina: 50, satiety: 50, cleanliness: 50, coins: 100,
        force: 5, intelligence: 5, charm: 5,
        update: jest.fn().mockResolvedValue(),
        increment: jest.fn().mockResolvedValue(),
      };
      Pet.findOne.mockResolvedValue(pet);
      MiniGame.findByPk.mockResolvedValue({
        id: 1, status: 1, requireLevel: 1, staminaCost: 5, satietyCost: 5, cleanlinessCost: 5,
        dailyFreeLimit: 10, rewardCoinsMin: 10, rewardCoinsMax: 30, rewardExpMin: 1, rewardExpMax: 5,
        attrBonus: { force: 1, intelligence: 0, charm: 0 },
      });
      GameRecord.count.mockResolvedValue(0);
      GameRecord.create.mockResolvedValue({ id: 1 });

      const result = await gameService.submitResult(1, 1, 1, { score: 100, result: 'win' });
      expect(result.coinsEarned).toBeGreaterThanOrEqual(10);
      expect(result.coinsEarned).toBeLessThanOrEqual(30);
      expect(levelService.addExp).toHaveBeenCalled();
      // 战力加成已应用
      expect(result.attrApplied).toEqual({ force: 1, intelligence: 0, charm: 0 });
      expect(result.attrGained).toEqual({ force: 1, intelligence: 0, charm: 0 });
    });

    it('should give 0 reward on lose', async () => {
      const pet = {
        id: 1, userId: 1, level: 20, stamina: 50, satiety: 50, cleanliness: 50, coins: 100,
        force: 5, intelligence: 5, charm: 5,
        update: jest.fn().mockResolvedValue(),
        increment: jest.fn().mockResolvedValue(),
      };
      Pet.findOne.mockResolvedValue(pet);
      MiniGame.findByPk.mockResolvedValue({
        id: 1, status: 1, requireLevel: 1, staminaCost: 5, satietyCost: 5, cleanlinessCost: 5,
        dailyFreeLimit: 10, rewardCoinsMin: 10, rewardCoinsMax: 30, rewardExpMin: 0, rewardExpMax: 5,
        attrBonus: null,
      });
      GameRecord.count.mockResolvedValue(0);
      GameRecord.create.mockResolvedValue({ id: 1 });

      const result = await gameService.submitResult(1, 1, 1, { score: 0, result: 'lose' });
      expect(result.coinsEarned).toBe(0);
      expect(result.attrApplied).toBeNull();
    });

    it('should give half reward on draw', async () => {
      const pet = {
        id: 1, userId: 1, level: 20, stamina: 50, satiety: 50, cleanliness: 50, coins: 100,
        force: 5, intelligence: 5, charm: 5,
        update: jest.fn().mockResolvedValue(),
        increment: jest.fn().mockResolvedValue(),
      };
      Pet.findOne.mockResolvedValue(pet);
      MiniGame.findByPk.mockResolvedValue({
        id: 1, status: 1, requireLevel: 1, staminaCost: 5, satietyCost: 5, cleanlinessCost: 5,
        dailyFreeLimit: 10, rewardCoinsMin: 10, rewardCoinsMax: 30, rewardExpMin: 4, rewardExpMax: 8,
        attrBonus: null,
      });
      GameRecord.count.mockResolvedValue(0);
      GameRecord.create.mockResolvedValue({ id: 1 });

      const result = await gameService.submitResult(1, 1, 1, { score: 50, result: 'draw' });
      expect(result.coinsEarned).toBe(5); // 10/2 = 5
      expect(result.expEarned).toBe(2); // 4/2 = 2
    });
  });

  describe('getLeaderboard', () => {
    it('should return top scores', async () => {
      GameRecord.findAll.mockResolvedValue([{ id: 1, score: 100 }]);
      const result = await gameService.getLeaderboard(1, 10);
      expect(result).toHaveLength(1);
    });
  });
});
