const pedigreeService = require('../../../src/modules/social/services/pedigree.service');

// Mock 模块（与 marriage.service.test.js 风格一致，提供显式工厂避免关联副作用）
jest.mock('../../../src/modules/social/models', () => ({
  Marriage: { findByPk: jest.fn(), findOne: jest.fn(), create: jest.fn() },
  PetEgg: { findByPk: jest.fn(), count: jest.fn(), findAll: jest.fn(), create: jest.fn() },
  Friendship: {},
  PetVisit: {},
}));

jest.mock('../../../src/models', () => ({
  Pet: { findOne: jest.fn(), findByPk: jest.fn(), create: jest.fn() },
  User: {},
  Role: {},
  Permission: {},
  UserRole: {},
  RolePermission: {},
  Address: {},
  Favorite: {},
  History: {},
  PasswordReset: {},
}));

jest.mock('../../../src/modules/pet-game/models', () => ({
  Pet: { findByPk: jest.fn(), create: jest.fn() },
  PetSpecies: {},
  Task: {},
  TaskAssignment: {},
  Course: {},
  PetCourse: {},
  Job: {},
  PetJob: {},
  Cosmetic: {},
  PetCosmetic: {},
  MiniGame: {},
  GameRecord: {},
  VirtualOpponent: {},
  BattleRecord: {},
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

const { Pet } = require('../../../src/models');
const { PetEgg } = require('../../../src/modules/social/models');

describe('PedigreeService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAncestors', () => {
    it('宠物无 originEggId（领养）应返回空 Map', async () => {
      Pet.findByPk = jest.fn().mockResolvedValue({ id: 1, originEggId: null });
      const ancestors = await pedigreeService.getAncestors(1, 3, {});
      expect(ancestors.size).toBe(0);
      expect(Pet.findByPk).toHaveBeenCalledWith(1, { attributes: ['id', 'originEggId'], transaction: {} });
    });

    it('应正确追溯父方和母方', async () => {
      // petId=1 的父母是 2 和 3
      Pet.findByPk = jest.fn()
        .mockResolvedValueOnce({ id: 1, originEggId: 100 })  // pet 1
        .mockResolvedValueOnce({ id: 2, originEggId: null }) // 父方 pet 2，无祖辈
        .mockResolvedValueOnce({ id: 3, originEggId: null });// 母方 pet 3，无祖辈
      PetEgg.findByPk = jest.fn().mockResolvedValue({
        parentIdA: 2,
        parentIdB: 3,
      });

      const ancestors = await pedigreeService.getAncestors(1, 3, {});
      expect(ancestors.size).toBe(2);
      expect(ancestors.get(2)).toBe(1);  // 父方 depth=1
      expect(ancestors.get(3)).toBe(1);  // 母方 depth=1
    });

    it('应正确递归三代', async () => {
      // 族谱：1 -> 父2母3；2 -> 父4母5；4 -> 父6母7
      const petMap = {
        1: { id: 1, originEggId: 101 },
        2: { id: 2, originEggId: 102 },
        3: { id: 3, originEggId: null },
        4: { id: 4, originEggId: 104 },
        5: { id: 5, originEggId: null },
        6: { id: 6, originEggId: null },
        7: { id: 7, originEggId: null },
      };
      const eggMap = {
        101: { parentIdA: 2, parentIdB: 3 },
        102: { parentIdA: 4, parentIdB: 5 },
        104: { parentIdA: 6, parentIdB: 7 },
      };
      Pet.findByPk = jest.fn().mockImplementation((id) => Promise.resolve(petMap[id]));
      PetEgg.findByPk = jest.fn().mockImplementation((id) => Promise.resolve(eggMap[id]));

      const ancestors = await pedigreeService.getAncestors(1, 3, {});
      // 应包含 2,3,4,5,6,7
      expect(ancestors.get(2)).toBe(1);
      expect(ancestors.get(3)).toBe(1);
      expect(ancestors.get(4)).toBe(2);
      expect(ancestors.get(5)).toBe(2);
      expect(ancestors.get(6)).toBe(3);
      expect(ancestors.get(7)).toBe(3);
    });

    it('深度限制应生效', async () => {
      const petMap = {
        1: { id: 1, originEggId: 101 },
        2: { id: 2, originEggId: null },
      };
      Pet.findByPk = jest.fn().mockImplementation((id) => Promise.resolve(petMap[id]));
      PetEgg.findByPk = jest.fn().mockResolvedValue({ parentIdA: 2, parentIdB: 3 });

      const ancestors = await pedigreeService.getAncestors(1, 0, {});
      expect(ancestors.size).toBe(0);
    });
  });

  describe('isCloseRelative', () => {
    it('同一只宠物应返回 true', async () => {
      const result = await pedigreeService.isCloseRelative(1, 1, {});
      expect(result).toBe(true);
    });

    it('兄妹关系（共同父母）应返回 true', async () => {
      // pet1 父母=2,3；pet4 父母=2,5（共同父 2）
      const petMap = {
        1: { id: 1, originEggId: 101 },
        4: { id: 4, originEggId: 104 },
        2: { id: 2, originEggId: null },
        3: { id: 3, originEggId: null },
        5: { id: 5, originEggId: null },
      };
      const eggMap = {
        101: { parentIdA: 2, parentIdB: 3 },
        104: { parentIdA: 2, parentIdB: 5 },
      };
      Pet.findByPk = jest.fn().mockImplementation((id) => Promise.resolve(petMap[id]));
      PetEgg.findByPk = jest.fn().mockImplementation((id) => Promise.resolve(eggMap[id]));

      const result = await pedigreeService.isCloseRelative(1, 4, {});
      expect(result).toBe(true);
    });

    it('表兄妹（共同祖父母 depthA=2, depthB=2）应返回 false', async () => {
      // pet1 -> 父2母3；2 -> 父6母7
      // pet4 -> 父8母9；8 -> 父6母10
      // 共同祖先是 6，depthA=2, depthB=2, sum=4 > 3，不是近亲
      const petMap = {
        1: { id: 1, originEggId: 101 },
        2: { id: 2, originEggId: 102 },
        3: { id: 3, originEggId: null },
        4: { id: 4, originEggId: 104 },
        8: { id: 8, originEggId: 108 },
        9: { id: 9, originEggId: null },
        6: { id: 6, originEggId: null },
        7: { id: 7, originEggId: null },
        10: { id: 10, originEggId: null },
      };
      const eggMap = {
        101: { parentIdA: 2, parentIdB: 3 },
        102: { parentIdA: 6, parentIdB: 7 },
        104: { parentIdA: 8, parentIdB: 9 },
        108: { parentIdA: 6, parentIdB: 10 },
      };
      Pet.findByPk = jest.fn().mockImplementation((id) => Promise.resolve(petMap[id]));
      PetEgg.findByPk = jest.fn().mockImplementation((id) => Promise.resolve(eggMap[id]));

      const result = await pedigreeService.isCloseRelative(1, 4, {});
      expect(result).toBe(false);
    });

    it('双方均领养（无 originEggId）应返回 false', async () => {
      Pet.findByPk = jest.fn().mockResolvedValue({ id: 1, originEggId: null });
      const result = await pedigreeService.isCloseRelative(1, 2, {});
      expect(result).toBe(false);
    });

    it('父女关系应返回 true（A 是 B 的父亲）', async () => {
      // pet1 是 pet2 的父亲：pet2 的 originEggId 指向的蛋 parentIdA=1
      const petMap = {
        1: { id: 1, originEggId: null },  // pet1 是领养的
        2: { id: 2, originEggId: 202 },
      };
      const eggMap = {
        202: { parentIdA: 1, parentIdB: 3 },
      };
      Pet.findByPk = jest.fn().mockImplementation((id) => Promise.resolve(petMap[id]));
      PetEgg.findByPk = jest.fn().mockImplementation((id) => Promise.resolve(eggMap[id]));

      const result = await pedigreeService.isCloseRelative(1, 2, {});
      expect(result).toBe(true);
    });
  });

  describe('getPedigreeTree', () => {
    it('应返回嵌套树结构', async () => {
      const petMap = {
        1: { id: 1, name: '小宠', gender: 'male', level: 5, originEggId: 101, speciesId: 1 },
        2: { id: 2, name: '父', gender: 'male', level: 15, originEggId: null, speciesId: 1 },
        3: { id: 3, name: '母', gender: 'female', level: 15, originEggId: null, speciesId: 1 },
      };
      const eggMap = {
        101: { parentIdA: 2, parentIdB: 3, generation: 2 },
      };
      Pet.findByPk = jest.fn().mockImplementation((id, opts) => {
        const pet = petMap[id];
        if (!pet) return Promise.resolve(null);
        // 模拟 attributes 过滤
        if (opts && opts.attributes) {
          const filtered = {};
          opts.attributes.forEach(a => { filtered[a] = pet[a]; });
          filtered.id = pet.id;
          return Promise.resolve(filtered);
        }
        return Promise.resolve(pet);
      });
      PetEgg.findByPk = jest.fn().mockImplementation((id, opts) => {
        const egg = eggMap[id];
        if (!egg) return Promise.resolve(null);
        if (opts && opts.attributes) {
          const filtered = {};
          opts.attributes.forEach(a => { filtered[a] = egg[a]; });
          return Promise.resolve(filtered);
        }
        return Promise.resolve(egg);
      });

      const tree = await pedigreeService.getPedigreeTree(1, 3, {});
      expect(tree.petId).toBe(1);
      expect(tree.parents.length).toBe(2);
      expect(tree.parents[0].petId).toBe(2);
      expect(tree.parents[1].petId).toBe(3);
    });

    it('领养宠物（无 originEggId）应返回空 parents', async () => {
      Pet.findByPk = jest.fn().mockImplementation((id, opts) => {
        const pet = { id: 1, name: '小宠', gender: 'male', level: 5, originEggId: null, speciesId: 1 };
        if (opts && opts.attributes) {
          const filtered = {};
          opts.attributes.forEach(a => { filtered[a] = pet[a]; });
          filtered.id = pet.id;
          return Promise.resolve(filtered);
        }
        return Promise.resolve(pet);
      });

      const tree = await pedigreeService.getPedigreeTree(1, 3, {});
      expect(tree.parents.length).toBe(0);
    });
  });
});
