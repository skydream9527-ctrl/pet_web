const express = require('express');
const router = express.Router();
const battleController = require('../controllers/battle.controller');
const auth = require('../../../middlewares/auth');

router.use(auth);

// 对手相关
router.get('/opponents', battleController.getOpponentList);
router.get('/opponents/match', battleController.matchOpponent);
router.get('/opponents/:id', battleController.getOpponentDetail);

// 战斗
router.post('/start', battleController.startBattle);

// 记录
router.get('/records', battleController.getBattleRecords);
router.get('/leaderboard', battleController.getLeaderboard);

module.exports = router;
