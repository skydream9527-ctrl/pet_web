const { expRequiredForLevel, totalExpRequiredForLevel, totalExpToLevel, addExp } = require('../../../src/modules/pet-game/services/level.service');

describe('LevelService', () => {
  describe('expRequiredForLevel', () => {
    it('should return 0 for level 1', () => {
      expect(expRequiredForLevel(1)).toBe(0);
    });

    it('should return 100 for level 2', () => {
      expect(expRequiredForLevel(2)).toBe(100);
    });

    it('should return 200 for level 3', () => {
      expect(expRequiredForLevel(3)).toBe(200);
    });

    it('should return 400 for level 4', () => {
      expect(expRequiredForLevel(4)).toBe(400);
    });

    it('should return 0 for level 0', () => {
      expect(expRequiredForLevel(0)).toBe(0);
    });
  });

  describe('totalExpRequiredForLevel', () => {
    it('should return 0 for level 1', () => {
      expect(totalExpRequiredForLevel(1)).toBe(0);
    });

    it('should return 100 for level 2', () => {
      expect(totalExpRequiredForLevel(2)).toBe(100);
    });

    it('should return 300 for level 3', () => {
      expect(totalExpRequiredForLevel(3)).toBe(300);
    });

    it('should return 700 for level 4', () => {
      expect(totalExpRequiredForLevel(4)).toBe(700);
    });
  });

  describe('totalExpToLevel', () => {
    it('should return level 1 for 0 exp', () => {
      const result = totalExpToLevel(0);
      expect(result.level).toBe(1);
      expect(result.currentLevelExp).toBe(0);
    });

    it('should return level 2 for 100 exp', () => {
      const result = totalExpToLevel(100);
      expect(result.level).toBe(2);
      expect(result.currentLevelExp).toBe(0);
    });

    it('should return level 2 for 250 exp', () => {
      const result = totalExpToLevel(250);
      expect(result.level).toBe(2);
      expect(result.currentLevelExp).toBe(150);
    });

    it('should return level 3 for 300 exp', () => {
      const result = totalExpToLevel(300);
      expect(result.level).toBe(3);
      expect(result.currentLevelExp).toBe(0);
    });
  });

  describe('addExp', () => {
    it('should add exp and detect level up', async () => {
      const pet = { level: 1, exp: 50, totalExp: 50, update: jest.fn().mockResolvedValue(true) };
      const result = await addExp(pet, 60);
      // 50 + 60 = 110, should reach level 2 (needs 100)
      expect(result.leveledUp).toBe(true);
      expect(result.newLevel).toBe(2);
    });

    it('should not level up if exp insufficient', async () => {
      const pet = { level: 1, exp: 30, totalExp: 30, update: jest.fn().mockResolvedValue(true) };
      const result = await addExp(pet, 50);
      // 30 + 50 = 80, still level 1
      expect(result.leveledUp).toBe(false);
      expect(result.newLevel).toBe(1);
    });

    it('should handle multi-level jump', async () => {
      const pet = {
        level: 1, exp: 0, totalExp: 0,
        update: jest.fn().mockResolvedValue(true),
      };
      // 0 + 350 = 350, level 1->2 (100), 2->3 (200) total 300, remaining 50 -> level 3
      const result = await addExp(pet, 350);
      expect(result.leveledUp).toBe(true);
      expect(result.newLevel).toBe(3);
    });
  });
});
