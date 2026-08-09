const scheduler = require('../../../src/modules/pet-game/services/scheduler.service');

jest.mock('../../../src/modules/pet-game/services/decay.service', () => ({
  runDecayCycle: jest.fn().mockResolvedValue(0),
  runMoodPenalty: jest.fn().mockResolvedValue(0),
}));

jest.mock('../../../src/modules/pet-game/services/task.service', () => ({
  checkCompletedTasks: jest.fn().mockResolvedValue(0),
}));

jest.mock('../../../src/utils/logger', () => ({
  logInfo: jest.fn(),
  logError: jest.fn(),
}));

describe('Scheduler Service', () => {
  afterEach(() => {
    scheduler.stop();
  });

  it('should start and set isRunning=true', () => {
    scheduler.start();
    const status = scheduler.getStatus();
    expect(status.isRunning).toBe(true);
  });

  it('should not start twice', () => {
    scheduler.start();
    scheduler.start(); // second call should be no-op
    const status = scheduler.getStatus();
    expect(status.isRunning).toBe(true);
  });

  it('should stop and set isRunning=false', () => {
    scheduler.start();
    scheduler.stop();
    const status = scheduler.getStatus();
    expect(status.isRunning).toBe(false);
  });

  it('should expose intervals in status', () => {
    const status = scheduler.getStatus();
    expect(status.intervals).toBeDefined();
    expect(status.intervals.taskSettle).toBe(60000);
    expect(status.intervals.decay).toBe(600000);
    expect(status.intervals.moodPenalty).toBe(1800000);
  });
});
