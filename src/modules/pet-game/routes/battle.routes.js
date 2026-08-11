const express = require('express');
const router = express.Router();
const battleController = require('../controllers/battle.controller');
const auth = require('../../../middlewares/auth');

router.use(auth);

/**
 * @openapi
 * /pet/battles/opponents:
 *   get:
 *     tags: [Battle]
 *     summary: 获取对手列表
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: 对手列表 }
 */
router.get('/opponents', battleController.getOpponentList);

/**
 * @openapi
 * /pet/battles/opponents/match:
 *   get:
 *     tags: [Battle]
 *     summary: 匹配对手
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: 匹配到的对手 }
 */
router.get('/opponents/match', battleController.matchOpponent);

/**
 * @openapi
 * /pet/battles/opponents/{id}:
 *   get:
 *     tags: [Battle]
 *     summary: 获取对手详情
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 对手详情 }
 *       404: { description: 对手不存在 }
 */
router.get('/opponents/:id', battleController.getOpponentDetail);

/**
 * @openapi
 * /pet/battles/start:
 *   post:
 *     tags: [Battle]
 *     summary: 发起战斗
 *     security: [{ bearerAuth: [] }]
 *     requestBody: { required: true, content: { application/json: { schema: { type: object } } } }
 *     responses:
 *       200: { description: 战斗结果 }
 *       400: { description: 参数错误 }
 */
router.post('/start', battleController.startBattle);

/**
 * @openapi
 * /pet/battles/records:
 *   get:
 *     tags: [Battle]
 *     summary: 获取战斗记录
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: 战斗记录列表 }
 */
router.get('/records', battleController.getBattleRecords);

/**
 * @openapi
 * /pet/battles/leaderboard:
 *   get:
 *     tags: [Battle]
 *     summary: 战斗排行榜
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: 排行榜列表 }
 */
router.get('/leaderboard', battleController.getLeaderboard);

module.exports = router;
