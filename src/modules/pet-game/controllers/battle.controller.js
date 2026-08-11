const battleService = require('../services/battle.service');
const { success, error } = require('../../../utils/response');

class BattleController {
  async matchOpponent(req, res, next) {
    try {
      const { petId } = req.query;
      const opponents = await battleService.matchOpponent(parseInt(petId));
      return success(res, opponents);
    } catch (err) { next(err); }
  }

  async getOpponentList(req, res, next) {
    try {
      const opponents = await battleService.getOpponentList(req.query);
      return success(res, opponents);
    } catch (err) { next(err); }
  }

  async getOpponentDetail(req, res, next) {
    try {
      const opponent = await battleService.getOpponentDetail(req.params.id);
      if (!opponent) return error(res, { code: 7701, message: '对手不存在' });
      return success(res, opponent);
    } catch (err) { next(err); }
  }

  async startBattle(req, res, next) {
    try {
      const { petId, opponentId } = req.body;
      const result = await battleService.startBattle(req.user.id, petId, opponentId);
      return success(res, result, 201);
    } catch (err) { next(err); }
  }

  async getBattleRecords(req, res, next) {
    try {
      const { petId, limit } = req.query;
      const records = await battleService.getBattleRecords(
        req.user.id, parseInt(petId), parseInt(limit) || 20
      );
      return success(res, records);
    } catch (err) { next(err); }
  }

  async getLeaderboard(req, res, next) {
    try {
      const leaderboard = await battleService.getLeaderboard(parseInt(req.query.limit) || 20);
      return success(res, leaderboard);
    } catch (err) { next(err); }
  }
}

module.exports = new BattleController();
