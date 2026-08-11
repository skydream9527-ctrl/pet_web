const express = require('express');
const router = express.Router();
const gameController = require('../controllers/game.controller');
const authMiddleware = require('../../../middlewares/auth');

// 公开：游戏列表、详情、排行榜
router.get('/', gameController.list);
router.get('/:id/leaderboard', gameController.leaderboard);
router.get('/:id', gameController.detail);

// 需登录
router.use(authMiddleware());

router.post('/start', gameController.start);
router.post('/submit', gameController.submit);
router.get('/my/records', gameController.myRecords);

module.exports = router;
