jest.mock('../../../src/modules/pet-game/models', () => ({
  Job: { findByPk: jest.fn(), findAll: jest.fn() },
  PetJob: { findByPk: jest.fn(), findAll: jest.fn(), create: jest.fn() },
  Pet: { findOne: jest.fn() },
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

const jobService = require('../../../src/modules/pet-game/services/job.service');
const { Job, PetJob, Pet } = require('../../../src/modules/pet-game/models');

describe('JobService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('getJobList', () => {
    it('should return all active jobs', async () => {
      Job.findAll.mockResolvedValue([{ id: 1 }]);
      const result = await jobService.getJobList();
      expect(result).toHaveLength(1);
      expect(Job.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: 1 },
        })
      );
    });
  });

  describe('getJobDetail', () => {
    it('should return job by id', async () => {
      Job.findByPk.mockResolvedValue({ id: 1, name: '搬砖工' });
      const result = await jobService.getJobDetail(1);
      expect(result.id).toBe(1);
    });
  });

  describe('startWork', () => {
    it('should throw 7107 if pet not found', async () => {
      Pet.findOne.mockResolvedValue(null);
      await expect(jobService.startWork(1, 1, 1)).rejects.toMatchObject({ code: 7107 });
    });

    it('should throw 7106 if pet busy', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, status: 'busy' });
      await expect(jobService.startWork(1, 1, 1)).rejects.toMatchObject({ code: 7106 });
    });

    it('should throw 7208 if job not found', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, status: 'idle', level: 5, stamina: 80, satiety: 80 });
      Job.findByPk.mockResolvedValue(null);
      await expect(jobService.startWork(1, 1, 1)).rejects.toMatchObject({ code: 7208 });
    });

    it('should throw 7105 if level insufficient', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, status: 'idle', level: 1, stamina: 80, satiety: 80 });
      Job.findByPk.mockResolvedValue({ id: 1, status: 1, requireLevel: 10, requireEdu: 'none' });
      await expect(jobService.startWork(1, 1, 1)).rejects.toMatchObject({ code: 7105 });
    });

    it('should throw 7104 if stamina insufficient', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, status: 'idle', level: 10, stamina: 5, satiety: 80 });
      Job.findByPk.mockResolvedValue({
        id: 1, status: 1, requireLevel: 5, requireEdu: 'none', staminaCost: 10,
      });
      await expect(jobService.startWork(1, 1, 1)).rejects.toMatchObject({ code: 7104 });
    });

    it('should throw 7103 if satiety too low', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, status: 'idle', level: 10, stamina: 80, satiety: 10 });
      Job.findByPk.mockResolvedValue({
        id: 1, status: 1, requireLevel: 5, requireEdu: 'none', staminaCost: 10,
      });
      await expect(jobService.startWork(1, 1, 1)).rejects.toMatchObject({ code: 7103 });
    });
  });

  describe('getMyJobRecords', () => {
    it('should return job records for pet', async () => {
      PetJob.findAll.mockResolvedValue([{ id: 1, petId: 1 }]);
      const result = await jobService.getMyJobRecords(1);
      expect(result).toHaveLength(1);
      expect(PetJob.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { petId: 1 },
        })
      );
    });
  });
});
