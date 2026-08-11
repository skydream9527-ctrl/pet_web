const gameService = require('../services/game.service');
const { success, error } = require('../../../utils/response');

async function list(req, res) {
  try {
    const games = await gameService.getGameList(req.query);
    return success(res, games);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function detail(req, res) {
  try {
    const game = await gameService.getGameDetail(req.params.id);
    if (!game) return error(res, 7601, '游戏不存在', 404);
    return success(res, game);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function start(req, res) {
  try {
    const { petId, gameId } = req.body;
    const result = await gameService.startGame(req.user.id, petId, gameId);
    return success(res, result);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function submit(req, res) {
  try {
    const { petId, gameId, score, result } = req.body;
    const resultObj = await gameService.submitResult(req.user.id, petId, gameId, { score, result });
    return success(res, resultObj);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function myRecords(req, res) {
  try {
    const { petId } = req.query;
    const list = await gameService.getMyRecords(req.user.id, petId, req.query.limit);
    return success(res, list);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function leaderboard(req, res) {
  try {
    const list = await gameService.getLeaderboard(req.params.id, req.query.limit);
    return success(res, list);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

module.exports = { list, detail, start, submit, myRecords, leaderboard };
