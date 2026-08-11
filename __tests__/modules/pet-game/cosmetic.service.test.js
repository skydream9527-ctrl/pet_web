jest.mock('../../../src/modules/pet-game/models', () => ({
  Cosmetic: { findByPk: jest.fn(), findAll: jest.fn(), findOrCreate: jest.fn() },
  PetCosmetic: { findByPk: jest.fn(), findOne: jest.fn(), findAll: jest.fn(), create: jest.fn(), update: jest.fn() },
  Pet: { findOne: jest.fn() },
  CosmeticSet: { findByPk: jest.fn(), findAll: jest.fn(), findOrCreate: jest.fn() },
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

const cosmeticService = require('../../../src/modules/pet-game/services/cosmetic.service');
const { Cosmetic, PetCosmetic, Pet } = require('../../../src/modules/pet-game/models');

describe('CosmeticService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('getCosmeticList', () => {
    it('should return filtered cosmetics', async () => {
      Cosmetic.findAll.mockResolvedValue([{ id: 1 }]);
      const result = await cosmeticService.getCosmeticList({ slot: 'head' });
      expect(result).toHaveLength(1);
      expect(Cosmetic.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ slot: 'head', status: 1 }),
        })
      );
    });
  });

  describe('getCosmeticDetail', () => {
    it('should return cosmetic by id', async () => {
      Cosmetic.findByPk.mockResolvedValue({ id: 1, name: '皇冠' });
      const result = await cosmeticService.getCosmeticDetail(1);
      expect(result.id).toBe(1);
    });
  });

  describe('purchase', () => {
    it('should throw 7107 if pet not found', async () => {
      Pet.findOne.mockResolvedValue(null);
      await expect(cosmeticService.purchase(1, 1, 1)).rejects.toMatchObject({ code: 7107 });
    });

    it('should throw 7301 if cosmetic not found', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, level: 20, coins: 1000, update: jest.fn() });
      Cosmetic.findByPk.mockResolvedValue(null);
      await expect(cosmeticService.purchase(1, 1, 1)).rejects.toMatchObject({ code: 7301 });
    });

    it('should throw 7105 if level insufficient', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, level: 5, coins: 1000, update: jest.fn() });
      Cosmetic.findByPk.mockResolvedValue({ id: 1, status: 1, requireLevel: 15, price: 100 });
      await expect(cosmeticService.purchase(1, 1, 1)).rejects.toMatchObject({ code: 7105 });
    });

    it('should throw 7302 if already owned', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, level: 20, coins: 1000, update: jest.fn() });
      Cosmetic.findByPk.mockResolvedValue({ id: 1, status: 1, requireLevel: 15, price: 100 });
      PetCosmetic.findOne.mockResolvedValue({ id: 1 });
      await expect(cosmeticService.purchase(1, 1, 1)).rejects.toMatchObject({ code: 7302 });
    });

    it('should throw 7001 if coins insufficient', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, level: 20, coins: 50, update: jest.fn() });
      Cosmetic.findByPk.mockResolvedValue({ id: 1, status: 1, requireLevel: 15, price: 100 });
      PetCosmetic.findOne.mockResolvedValue(null);
      await expect(cosmeticService.purchase(1, 1, 1)).rejects.toMatchObject({ code: 7001 });
    });
  });

  describe('equip', () => {
    it('should throw 7303 if ownership not found', async () => {
      PetCosmetic.findByPk.mockResolvedValue(null);
      await expect(cosmeticService.equip(1, 1, 1)).rejects.toMatchObject({ code: 7303 });
    });

    it('should throw 7107 if pet not owned by user', async () => {
      PetCosmetic.findByPk.mockResolvedValue({
        id: 1,
        Pet: { userId: 2 },
        cosmetic: { slot: 'head' },
        update: jest.fn(),
      });
      await expect(cosmeticService.equip(1, 1, 1)).rejects.toMatchObject({ code: 7107 });
    });
  });

  describe('getEquippedEffects', () => {
    it('should aggregate effects from equipped cosmetics', async () => {
      PetCosmetic.findAll.mockResolvedValue([
        { cosmetic: { effect: { mood: 5, satiety: 3 } } },
        { cosmetic: { effect: { mood: 10, stamina: 5 } } },
      ]);
      const result = await cosmeticService.getEquippedEffects(1);
      const effects = result.effects;
      expect(effects.mood).toBe(15);
      expect(effects.satiety).toBe(3);
      expect(effects.stamina).toBe(5);
      // 战力属性默认 0
      expect(effects.force).toBe(0);
      expect(effects.intelligence).toBe(0);
      expect(effects.charm).toBe(0);
      expect(effects.battlePowerBonus).toBe(0);
      expect(result.totalCount).toBe(2);
      expect(result.activatedSets).toEqual([]);
    });

    it('should handle no equipped cosmetics', async () => {
      PetCosmetic.findAll.mockResolvedValue([]);
      const result = await cosmeticService.getEquippedEffects(1);
      const effects = result.effects;
      expect(effects.mood).toBe(0);
      expect(result.totalCount).toBe(0);
    });

    it('should aggregate battle attrs from equipped cosmetics', async () => {
      PetCosmetic.findAll.mockResolvedValue([
        { cosmetic: { effect: { force: 3, battlePowerBonus: 10 } } },
        { cosmetic: { effect: { intelligence: 2, charm: 1, battlePowerBonus: 5 } } },
      ]);
      const result = await cosmeticService.getEquippedEffects(1);
      const effects = result.effects;
      expect(effects.force).toBe(3);
      expect(effects.intelligence).toBe(2);
      expect(effects.charm).toBe(1);
      expect(effects.battlePowerBonus).toBe(15);
    });

    it('should accept transaction parameter', async () => {
      const transaction = { LOCK: { UPDATE: 'UPDATE' } };
      PetCosmetic.findAll.mockResolvedValue([]);
      await cosmeticService.getEquippedEffects(1, transaction);
      expect(PetCosmetic.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ transaction })
      );
    });
  });
});
