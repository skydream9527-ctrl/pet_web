// Mock sequelize database (transaction support)
const mockTransaction = {
  commit: jest.fn().mockResolvedValue(),
  rollback: jest.fn().mockResolvedValue(),
  LOCK: { UPDATE: 'UPDATE' },
};
jest.mock('../../../src/config/database', () => ({
  sequelize: {
    transaction: jest.fn().mockResolvedValue(mockTransaction),
  },
}));

// Mock models
jest.mock('../../../src/modules/pet-game/models', () => ({
  Pet: {
    findOne: jest.fn(),
    findByPk: jest.fn(),
    findAll: jest.fn(),
    count: jest.fn(),
  },
  Task: {
    findByPk: jest.fn(),
    findAll: jest.fn(),
  },
  TaskAssignment: {
    create: jest.fn(),
    findAll: jest.fn(),
    findByPk: jest.fn(),
    update: jest.fn(),
  },
}));

jest.mock('../../../src/modules/pet-game/services/level.service', () => ({
  addExp: jest.fn(),
}));

jest.mock('../../../src/utils/logger', () => ({
  logInfo: jest.fn(),
  logError: jest.fn(),
}));

const taskService = require('../../../src/modules/pet-game/services/task.service');
const { Pet, Task, TaskAssignment } = require('../../../src/modules/pet-game/models');
const levelService = require('../../../src/modules/pet-game/services/level.service');

describe('TaskService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getTaskList', () => {
    it('should return all active tasks', async () => {
      Task.findAll.mockResolvedValue([{ id: 1, name: '送信' }]);
      const result = await taskService.getTaskList();
      expect(result).toHaveLength(1);
      expect(Task.findAll).toHaveBeenCalledWith(expect.objectContaining({
        where: { status: 1 },
      }));
    });
  });

  describe('getTaskDetail', () => {
    it('should return task by id', async () => {
      Task.findByPk.mockResolvedValue({ id: 1, name: '送信' });
      const result = await taskService.getTaskDetail(1);
      expect(result.id).toBe(1);
    });
  });

  describe('assignTask', () => {
    it('should throw 7107 if pet not found', async () => {
      Pet.findOne.mockResolvedValue(null);
      await expect(taskService.assignTask(1, 1, 1)).rejects.toMatchObject({ code: 7107 });
    });

    it('should throw 7106 if pet is busy', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, status: 'busy' });
      await expect(taskService.assignTask(1, 1, 1)).rejects.toMatchObject({ code: 7106 });
    });

    it('should throw 7108 if task not found', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, status: 'idle', update: jest.fn() });
      Task.findByPk.mockResolvedValue(null);
      await expect(taskService.assignTask(1, 1, 1)).rejects.toMatchObject({ code: 7108 });
    });

    it('should throw 7105 if level insufficient', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, status: 'idle', level: 1 });
      Task.findByPk.mockResolvedValue({ id: 1, status: 1, requiredLevel: 5 });
      await expect(taskService.assignTask(1, 1, 1)).rejects.toMatchObject({ code: 7105 });
    });

    it('should throw 7103 if satiety too low', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, status: 'idle', level: 5, satiety: 10 });
      Task.findByPk.mockResolvedValue({ id: 1, status: 1, requiredLevel: 1, minSatiety: 20 });
      await expect(taskService.assignTask(1, 1, 1)).rejects.toMatchObject({ code: 7103 });
    });

    it('should throw 7104 if stamina insufficient', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, status: 'idle', level: 5, satiety: 80, stamina: 5 });
      Task.findByPk.mockResolvedValue({ id: 1, status: 1, requiredLevel: 1, minSatiety: 20, staminaCost: 10 });
      await expect(taskService.assignTask(1, 1, 1)).rejects.toMatchObject({ code: 7104 });
    });

    it('should assign task successfully', async () => {
      const pet = {
        id: 1, status: 'idle', level: 5, satiety: 80, stamina: 100, totalExp: 0,
        update: jest.fn().mockResolvedValue(true),
        increment: jest.fn().mockResolvedValue(true),
      };
      Pet.findOne.mockResolvedValue(pet);
      Task.findByPk.mockResolvedValue({
        id: 1, status: 1, requiredLevel: 1, minSatiety: 20, staminaCost: 10,
        duration: 60, coinReward: 10, expReward: 5, name: '送信', description: 'desc',
      });
      TaskAssignment.create.mockResolvedValue({ id: 1 });

      const result = await taskService.assignTask(1, 1, 1);
      expect(result.assignment).toBeDefined();
      expect(pet.update).toHaveBeenCalledWith(
        expect.objectContaining({
          stamina: 90,
          status: 'busy',
        }),
        expect.any(Object)
      );
    });
  });

  describe('claimReward', () => {
    it('should throw 7201 if assignment not found', async () => {
      TaskAssignment.findByPk.mockResolvedValue(null);
      await expect(taskService.claimReward(1, 1)).rejects.toMatchObject({ code: 7201 });
    });

    it('should throw 7107 if pet does not belong to user', async () => {
      TaskAssignment.findByPk.mockResolvedValue({
        id: 1,
        Pet: { userId: 2 },
      });
      await expect(taskService.claimReward(1, 1)).rejects.toMatchObject({ code: 7107 });
    });

    it('should throw 7109 if task not completed and not yet completable', async () => {
      const future = new Date(Date.now() + 60000);
      TaskAssignment.findByPk.mockResolvedValue({
        id: 1,
        status: 'in_progress',
        completesAt: future,
        rewardClaimed: false,
        Pet: { userId: 1 },
        update: jest.fn(),
      });
      await expect(taskService.claimReward(1, 1)).rejects.toMatchObject({ code: 7109 });
    });

    it('should throw 7110 if reward already claimed', async () => {
      TaskAssignment.findByPk.mockResolvedValue({
        id: 1,
        status: 'completed',
        completesAt: new Date(Date.now() - 60000),
        rewardClaimed: true,
        Pet: { userId: 1 },
        update: jest.fn(),
      });
      await expect(taskService.claimReward(1, 1)).rejects.toMatchObject({ code: 7110 });
    });

    it('should claim reward successfully', async () => {
      const pet = {
        userId: 1, coins: 50, totalExp: 0,
        increment: jest.fn().mockResolvedValue(true),
        update: jest.fn().mockResolvedValue(true),
      };
      const assignment = {
        id: 1,
        status: 'completed',
        completesAt: new Date(Date.now() - 60000),
        rewardClaimed: false,
        Pet: pet,
        taskSnapshot: { coinReward: 30, expReward: 10 },
        update: jest.fn().mockResolvedValue(true),
      };
      TaskAssignment.findByPk.mockResolvedValue(assignment);
      levelService.addExp.mockResolvedValue({ leveledUp: false, newLevel: 1 });

      const result = await taskService.claimReward(1, 1);
      expect(result.coinReward).toBe(30);
      expect(pet.update).toHaveBeenCalled();
    });
  });
});
