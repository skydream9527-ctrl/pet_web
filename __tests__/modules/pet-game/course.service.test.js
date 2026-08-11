jest.mock('../../../src/modules/pet-game/models', () => ({
  Course: { findByPk: jest.fn(), findAll: jest.fn(), findOne: jest.fn() },
  PetCourse: { findOne: jest.fn(), findAll: jest.fn(), create: jest.fn() },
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

const courseService = require('../../../src/modules/pet-game/services/course.service');
const { Course, PetCourse, Pet } = require('../../../src/modules/pet-game/models');

describe('CourseService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('getCourseList', () => {
    it('should return filtered courses', async () => {
      Course.findAll.mockResolvedValue([{ id: 1 }]);
      const result = await courseService.getCourseList({ stage: 'primary' });
      expect(result).toHaveLength(1);
      expect(Course.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ stage: 'primary', status: 1 }),
        })
      );
    });
  });

  describe('getCourseDetail', () => {
    it('should return course by id', async () => {
      Course.findByPk.mockResolvedValue({ id: 1, name: '小学体育' });
      const result = await courseService.getCourseDetail(1);
      expect(result.id).toBe(1);
    });
  });

  describe('enroll', () => {
    it('should throw 7107 if pet not found', async () => {
      Pet.findOne.mockResolvedValue(null);
      await expect(courseService.enroll(1, 1, 1)).rejects.toMatchObject({ code: 7107 });
    });

    it('should throw 7202 if course not found', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, coins: 100, update: jest.fn() });
      Course.findByPk.mockResolvedValue(null);
      await expect(courseService.enroll(1, 1, 1)).rejects.toMatchObject({ code: 7202 });
    });

    it('should throw 7202 if course is closed', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, coins: 100, update: jest.fn() });
      Course.findByPk.mockResolvedValue({ id: 1, status: 0 });
      await expect(courseService.enroll(1, 1, 1)).rejects.toMatchObject({ code: 7202 });
    });

    it('should throw 7204 if already studying', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, coins: 100, update: jest.fn() });
      Course.findByPk.mockResolvedValue({ id: 1, status: 1 });
      PetCourse.findOne.mockResolvedValue({ status: 'studying' });
      await expect(courseService.enroll(1, 1, 1)).rejects.toMatchObject({ code: 7204 });
    });

    it('should throw 7203 if already graduated', async () => {
      Pet.findOne.mockResolvedValue({ id: 1, coins: 100, update: jest.fn() });
      Course.findByPk.mockResolvedValue({ id: 1, status: 1 });
      PetCourse.findOne.mockResolvedValue({ status: 'graduated' });
      await expect(courseService.enroll(1, 1, 1)).rejects.toMatchObject({ code: 7203 });
    });
  });

  describe('getMyEnrollments', () => {
    it('should return enrollments for pet', async () => {
      PetCourse.findAll.mockResolvedValue([{ id: 1, petId: 1 }]);
      const result = await courseService.getMyEnrollments(1);
      expect(result).toHaveLength(1);
      expect(PetCourse.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { petId: 1 },
        })
      );
    });
  });
});
