const request = require('supertest');
const express = require('express');

jest.mock('../../../../src/modules/social/services/marriage.service', () => ({
  propose: jest.fn(),
  accept: jest.fn(),
  decline: jest.fn(),
  divorce: jest.fn(),
  interact: jest.fn(),
  incubateEgg: jest.fn(),
  hatch: jest.fn(),
  getMyMarriage: jest.fn(),
  getMyEggs: jest.fn(),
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

const marriageService = require('../../../../src/modules/social/services/marriage.service');
const marriageController = require('../../../../src/modules/social/controllers/marriage.controller');

describe('MarriageController', () => {
  let app;
  beforeEach(() => {
    jest.clearAllMocks();
    app = express();
    app.use(express.json());
    app.use((req, res, next) => {
      req.user = { id: 1 };
      next();
    });
    app.post('/propose', marriageController.propose);
    app.post('/accept/:id', marriageController.accept);
    app.post('/decline/:id', marriageController.decline);
    app.post('/divorce/:id', marriageController.divorce);
    app.post('/interact/:id', marriageController.interact);
    app.post('/incubate/:id', marriageController.incubate);
    app.post('/hatch/:eggId', marriageController.hatch);
    app.get('/my/marriage', marriageController.myMarriage);
    app.get('/my/eggs', marriageController.myEggs);
    app.use((err, req, res, next) => {
      res.status(500).json({ success: false, message: err.message });
    });
  });

  describe('propose', () => {
    it('proposes successfully', async () => {
      marriageService.propose.mockResolvedValue({ id: 1, status: 'pending' });
      const res = await request(app).post('/propose').send({ proposerPetId: 1, targetPetId: 2 });
      expect(res.status).toBe(200);
      expect(marriageService.propose).toHaveBeenCalledWith(1, 1, 2, undefined);
    });
    it('handles propose error', async () => {
      marriageService.propose.mockRejectedValue({ code: 7501, message: '近亲不可结婚' });
      const res = await request(app).post('/propose').send({ proposerPetId: 1, targetPetId: 2 });
      expect(res.body.code).toBe(7501);
    });
  });

  describe('accept', () => {
    it('accepts proposal', async () => {
      marriageService.accept.mockResolvedValue({ id: 1, status: 'married' });
      const res = await request(app).post('/accept/1');
      expect(res.status).toBe(200);
      expect(marriageService.accept).toHaveBeenCalledWith(1, '1');
    });
  });

  describe('decline', () => {
    it('declines proposal', async () => {
      marriageService.decline.mockResolvedValue({ success: true });
      const res = await request(app).post('/decline/1');
      expect(res.status).toBe(200);
    });
  });

  describe('divorce', () => {
    it('divorces successfully', async () => {
      marriageService.divorce.mockResolvedValue({ success: true });
      const res = await request(app).post('/divorce/1');
      expect(res.status).toBe(200);
    });
  });

  describe('interact', () => {
    it('interacts successfully', async () => {
      marriageService.interact.mockResolvedValue({ loveValue: 80 });
      const res = await request(app).post('/interact/1').send({ action: 'date' });
      expect(res.status).toBe(200);
      expect(marriageService.interact).toHaveBeenCalledWith(1, '1', 'date');
    });
  });

  describe('incubate', () => {
    it('incubates egg', async () => {
      marriageService.incubateEgg.mockResolvedValue({ eggId: 1 });
      const res = await request(app).post('/incubate/1');
      expect(res.status).toBe(200);
    });
  });

  describe('hatch', () => {
    it('hatches egg', async () => {
      marriageService.hatch.mockResolvedValue({ petId: 10 });
      const res = await request(app).post('/hatch/1');
      expect(res.status).toBe(200);
      expect(marriageService.hatch).toHaveBeenCalledWith(1, '1');
    });
  });

  describe('myMarriage', () => {
    it('returns marriage info', async () => {
      marriageService.getMyMarriage.mockResolvedValue({ id: 1, status: 'married' });
      const res = await request(app).get('/my/marriage?petId=1');
      expect(res.status).toBe(200);
      expect(marriageService.getMyMarriage).toHaveBeenCalledWith('1');
    });
  });

  describe('myEggs', () => {
    it('returns eggs list', async () => {
      marriageService.getMyEggs.mockResolvedValue([{ id: 1, status: 'incubating' }]);
      const res = await request(app).get('/my/eggs');
      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0); expect(res.body.data).toHaveLength(1);
    });
  });
});
