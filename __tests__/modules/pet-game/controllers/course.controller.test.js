const request = require('supertest');
const express = require('express');

jest.mock('../../../../src/modules/pet-game/services/course.service', () => ({
  getCourseList: jest.fn(),
  getCourseDetail: jest.fn(),
  enroll: jest.fn(),
  studyLesson: jest.fn(),
  getMyEnrollments: jest.fn(),
  dropCourse: jest.fn(),
}));

jest.mock('../../../../src/utils/response', () => ({
  success: (res, data, message, status) => res.status(status || 200).json({ code: 0, message: message || 'success', data }),
  error: (res, codeOrErr, message, status) => {
    // 兼容 error(res, {code, message}) 和 error(res, code, message, status) 两种调用
    if (typeof codeOrErr === 'object') {
      return res.status(codeOrErr.status || 400).json({ code: codeOrErr.code, message: codeOrErr.message, data: null });
    }
    return res.status(status || 400).json({ code: codeOrErr, message, data: null });
  },
}));

const courseService = require('../../../../src/modules/pet-game/services/course.service');
const courseController = require('../../../../src/modules/pet-game/controllers/course.controller');

describe('CourseController', () => {
  let app;
  beforeEach(() => {
    jest.clearAllMocks();
    app = express();
    app.use(express.json());
    app.use((req, res, next) => {
      req.user = { id: 1 };
      next();
    });
    app.get('/', courseController.list);
    app.get('/:id', courseController.detail);
    app.post('/enroll', courseController.enroll);
    app.post('/study', courseController.study);
    app.get('/my/list', courseController.myList);
    app.delete('/drop/:courseId', courseController.drop);
    app.use((err, req, res, next) => {
      res.status(500).json({ success: false, message: err.message });
    });
  });

  describe('list', () => {
    it('returns course list', async () => {
      courseService.getCourseList.mockResolvedValue([{ id: 1, name: '基础训练' }]);
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0); expect(res.body.data).toHaveLength(1);
    });
    it('passes filters', async () => {
      courseService.getCourseList.mockResolvedValue([]);
      await request(app).get('/?stage=1');
      expect(courseService.getCourseList).toHaveBeenCalledWith({ stage: '1' });
    });
  });

  describe('detail', () => {
    it('returns course detail', async () => {
      courseService.getCourseDetail.mockResolvedValue({ id: 1, name: '基础训练' });
      const res = await request(app).get('/1');
      expect(res.status).toBe(200);
      expect(courseService.getCourseDetail).toHaveBeenCalledWith('1');
    });
    it('returns error when not found', async () => {
      courseService.getCourseDetail.mockResolvedValue(null);
      const res = await request(app).get('/999');
      expect(res.body.code).not.toBe(0);
    });
  });

  describe('enroll', () => {
    it('enrolls successfully', async () => {
      courseService.enroll.mockResolvedValue({ id: 1, status: 'enrolled' });
      const res = await request(app).post('/enroll').send({ courseId: 1, petId: 1 });
      expect(res.status).toBe(201);
      expect(courseService.enroll).toHaveBeenCalledWith(1, 1, 1);
    });
    it('handles enroll error', async () => {
      courseService.enroll.mockRejectedValue({ code: 7201, message: '已报名' });
      const res = await request(app).post('/enroll').send({ courseId: 1, petId: 1 });
      expect(res.body.code).not.toBe(0);
    });
  });

  describe('study', () => {
    it('studies successfully', async () => {
      courseService.studyLesson.mockResolvedValue({ progress: 50, completed: false });
      const res = await request(app).post('/study').send({ courseId: 1, petId: 1 });
      expect(res.status).toBe(200);
    });
  });

  describe('myList', () => {
    it('returns my enrollments', async () => {
      courseService.getMyEnrollments.mockResolvedValue([{ id: 1, courseId: 1 }]);
      const res = await request(app).get('/my/list?petId=1');
      expect(res.status).toBe(200);
      expect(courseService.getMyEnrollments).toHaveBeenCalledWith('1');
    });
  });

  describe('drop', () => {
    it('drops course successfully', async () => {
      courseService.dropCourse.mockResolvedValue({ success: true });
      const res = await request(app).delete('/drop/1').send({ petId: 1 });
      expect(res.status).toBe(200);
      expect(courseService.dropCourse).toHaveBeenCalledWith(1, 1, '1');
    });
  });
});
