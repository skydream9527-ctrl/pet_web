const request = require('supertest');
const express = require('express');

jest.mock('../../../../src/modules/pet-game/services/battle.service', () => ({
  matchOpponent: jest.fn(),
  getOpponentList: jest.fn(),
  getOpponentDetail: jest.fn(),
  startBattle: jest.fn(),
  getBattleRecords: jest.fn(),
  getLeaderboard: jest.fn(),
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

const battleService = require('../../../../src/modules/pet-game/services/battle.service');
const battleController = require('../../../../src/modules/pet-game/controllers/battle.controller');

describe('BattleController', () => {
  let app;
  beforeEach(() => {
    jest.clearAllMocks();
    app = express();
    app.use(express.json());
    app.use((req, res, next) => {
      req.user = { id: 1 };
      next();
    });
    app.get('/opponents', battleController.getOpponentList);
    app.get('/opponents/match', battleController.matchOpponent);
    app.get('/opponents/:id', battleController.getOpponentDetail);
    app.post('/start', battleController.startBattle);
    app.get('/records', battleController.getBattleRecords);
    app.get('/leaderboard', battleController.getLeaderboard);
    app.use((err, req, res, next) => {
      res.status(500).json({ success: false, message: err.message });
    });
  });

  describe('getOpponentList', () => {
    it('returns opponent list', async () => {
      battleService.getOpponentList.mockResolvedValue([{ id: 1, name: 'NPC1' }]);
      const res = await request(app).get('/opponents');
      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0); expect(res.body.data).toHaveLength(1);
    });
    it('passes query to service', async () => {
      battleService.getOpponentList.mockResolvedValue([]);
      await request(app).get('/opponents?difficulty=hard');
      expect(battleService.getOpponentList).toHaveBeenCalledWith({ difficulty: 'hard' });
    });
    it('handles service error', async () => {
      battleService.getOpponentList.mockRejectedValue(new Error('DB error'));
      const res = await request(app).get('/opponents');
      expect(res.status).toBe(500);
    });
  });

  describe('matchOpponent', () => {
    it('matches opponent by petId', async () => {
      battleService.matchOpponent.mockResolvedValue({ id: 1, name: 'NPC1' });
      const res = await request(app).get('/opponents/match?petId=1');
      expect(res.status).toBe(200);
      expect(battleService.matchOpponent).toHaveBeenCalledWith(1);
    });
  });

  describe('getOpponentDetail', () => {
    it('returns opponent when found', async () => {
      battleService.getOpponentDetail.mockResolvedValue({ id: 1, name: 'NPC1' });
      const res = await request(app).get('/opponents/1');
      expect(res.status).toBe(200);
      expect(res.body.code).toBe(0);
    });
    it('returns 400 when opponent not found', async () => {
      battleService.getOpponentDetail.mockResolvedValue(null);
      const res = await request(app).get('/opponents/999');
      expect(res.body.code).toBe(7701);
    });
  });

  describe('startBattle', () => {
    it('starts battle successfully', async () => {
      battleService.startBattle.mockResolvedValue({ result: 'win', coinsEarned: 100 });
      const res = await request(app).post('/start').send({ petId: 1, opponentId: 2 });
      expect(res.status).toBe(200);
      expect(battleService.startBattle).toHaveBeenCalledWith(1, 1, 2);
    });
    it('handles battle error', async () => {
      battleService.startBattle.mockRejectedValue({ code: 7703, message: '次数用完' });
      const res = await request(app).post('/start').send({ petId: 1, opponentId: 2 });
      expect(res.body.code).not.toBe(0);
    });
  });

  describe('getBattleRecords', () => {
    it('returns records with limit', async () => {
      battleService.getBattleRecords.mockResolvedValue([{ id: 1, result: 'win' }]);
      const res = await request(app).get('/records?petId=1&limit=10');
      expect(res.status).toBe(200);
      expect(battleService.getBattleRecords).toHaveBeenCalledWith(1, 1, 10);
    });
    it('defaults limit to 20', async () => {
      battleService.getBattleRecords.mockResolvedValue([]);
      await request(app).get('/records?petId=1');
      expect(battleService.getBattleRecords).toHaveBeenCalledWith(1, 1, 20);
    });
  });

  describe('getLeaderboard', () => {
    it('returns leaderboard', async () => {
      battleService.getLeaderboard.mockResolvedValue([{ id: 1, battlePower: 100 }]);
      const res = await request(app).get('/leaderboard?limit=5');
      expect(res.status).toBe(200);
      expect(battleService.getLeaderboard).toHaveBeenCalledWith(5);
    });
    it('defaults limit to 20', async () => {
      battleService.getLeaderboard.mockResolvedValue([]);
      await request(app).get('/leaderboard');
      expect(battleService.getLeaderboard).toHaveBeenCalledWith(20);
    });
  });
});
