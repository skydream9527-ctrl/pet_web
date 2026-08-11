jest.mock('../../../src/modules/social/models', () => ({
  Marriage: { findByPk: jest.fn(), findOne: jest.fn(), create: jest.fn() },
  PetEgg: { findByPk: jest.fn(), count: jest.fn(), findAll: jest.fn(), create: jest.fn() },
  Friendship: {},
}));

jest.mock('../../../src/models', () => ({
  Pet: { findOne: jest.fn(), findByPk: jest.fn(), create: jest.fn() },
  User: {},
}));

jest.mock('../../../src/modules/pet-game/models', () => ({
  Pet: { create: jest.fn() },
  PetSpecies: {},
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

const marriageService = require('../../../src/modules/social/services/marriage.service');
const { Marriage, PetEgg } = require('../../../src/modules/social/models');
const { Pet } = require('../../../src/models');

describe('MarriageService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('propose', () => {
    it('should throw 7107 if proposer pet not found', async () => {
      Pet.findOne.mockResolvedValue(null);
      await expect(marriageService.propose(1, 1, 2)).rejects.toMatchObject({ code: 7107 });
    });

    it('should throw 7501 if target pet not found', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, userId: 1, gender: 'male', level: 20, generation: 1 });
      Pet.findByPk.mockResolvedValue(null);
      await expect(marriageService.propose(1, 1, 2)).rejects.toMatchObject({ code: 7501 });
    });

    it('should throw 7503 if same gender', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, userId: 1, gender: 'male', level: 20, generation: 1 });
      Pet.findByPk.mockResolvedValue({ id: 2, gender: 'male', level: 20, generation: 1 });
      await expect(marriageService.propose(1, 1, 2)).rejects.toMatchObject({ code: 7503 });
    });

    it('should throw 7105 if level insufficient', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, userId: 1, gender: 'male', level: 10, generation: 1 });
      Pet.findByPk.mockResolvedValue({ id: 2, gender: 'female', level: 20, generation: 1 });
      await expect(marriageService.propose(1, 1, 2)).rejects.toMatchObject({ code: 7105 });
    });

    it('should throw 7504 if already married', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, userId: 1, gender: 'male', level: 20, generation: 1 });
      Pet.findByPk.mockResolvedValue({ id: 2, gender: 'female', level: 20, generation: 1 });
      Marriage.findOne.mockResolvedValue({ status: 'married' });
      await expect(marriageService.propose(1, 1, 2)).rejects.toMatchObject({ code: 7504 });
    });

    it('should create proposing marriage', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, userId: 1, gender: 'male', level: 20, generation: 1 });
      Pet.findByPk.mockResolvedValue({ id: 2, gender: 'female', level: 20, generation: 1 });
      Marriage.findOne.mockResolvedValue(null);
      Marriage.create.mockResolvedValue({ id: 1, status: 'proposing' });
      const result = await marriageService.propose(1, 1, 2);
      expect(result.marriage.status).toBe('proposing');
    });
  });

  describe('accept', () => {
    it('should throw 7506 if not found', async () => {
      Marriage.findByPk.mockResolvedValue(null);
      await expect(marriageService.accept(1, 1)).rejects.toMatchObject({ code: 7506 });
    });

    it('should throw 7508 if not target owner', async () => {
      Marriage.findByPk.mockResolvedValue({
        status: 'proposing',
        target: { userId: 2 },
        update: jest.fn(),
      });
      await expect(marriageService.accept(1, 1)).rejects.toMatchObject({ code: 7508 });
    });

    it('should accept marriage', async () => {
      const marriage = {
        status: 'proposing',
        target: { userId: 1 },
        update: jest.fn().mockResolvedValue(),
      };
      Marriage.findByPk.mockResolvedValue(marriage);
      const result = await marriageService.accept(1, 1);
      expect(result.marriage).toBeDefined();
    });
  });

  describe('incubateEgg', () => {
    it('should throw 7510 if not married', async () => {
      Marriage.findByPk.mockResolvedValue({
        status: 'divorced',
        proposer: { gender: 'male', generation: 1 },
        target: { gender: 'female', generation: 1, userId: 1 },
      });
      await expect(marriageService.incubateEgg(1, 1)).rejects.toMatchObject({ code: 7510 });
    });

    it('should throw 7511 if not female owner', async () => {
      Marriage.findByPk.mockResolvedValue({
        status: 'married',
        marriedAt: new Date(Date.now() - 300 * 60 * 60 * 1000),
        proposer: { gender: 'female', generation: 1, userId: 2, speciesId: 1 },
        target: { gender: 'male', generation: 1, userId: 1, speciesId: 1 },
      });
      await expect(marriageService.incubateEgg(1, 1)).rejects.toMatchObject({ code: 7511 });
    });

    it('should throw 7512 if not 200 hours', async () => {
      Marriage.findByPk.mockResolvedValue({
        status: 'married',
        marriedAt: new Date(),
        proposer: { gender: 'female', generation: 1, userId: 1, speciesId: 1 },
        target: { gender: 'male', generation: 1, userId: 2, speciesId: 1 },
      });
      await expect(marriageService.incubateEgg(1, 1)).rejects.toMatchObject({ code: 7512 });
    });
  });

  describe('hatch', () => {
    it('should throw 7514 if egg not found', async () => {
      PetEgg.findByPk.mockResolvedValue(null);
      await expect(marriageService.hatch(1, 1)).rejects.toMatchObject({ code: 7514 });
    });

    it('should throw 7515 if not owner', async () => {
      PetEgg.findByPk.mockResolvedValue({ ownerId: 2, status: 'incubating', hatchProgress: 0, update: jest.fn() });
      await expect(marriageService.hatch(1, 1)).rejects.toMatchObject({ code: 7515 });
    });

    it('should increase progress by 25', async () => {
      const egg = {
        ownerId: 1, status: 'incubating', hatchProgress: 0,
        update: jest.fn().mockResolvedValue(),
      };
      PetEgg.findByPk.mockResolvedValue(egg);
      const result = await marriageService.hatch(1, 1);
      expect(result.progress).toBe(25);
      expect(result.hatched).toBe(false);
    });
  });
});
