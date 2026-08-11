const express = require('express');
const router = express.Router();
const authMiddleware = require('../../../middlewares/auth');
const marriageController = require('../controllers/marriage.controller');

router.use(authMiddleware());

/**
 * @openapi
 * /marriage/propose:
 *   post:
 *     tags: [Marriage]
 *     summary: 向指定用户求婚
 *     security: [{ bearerAuth: [] }]
 *     requestBody: { required: true, content: { application/json: { schema: { type: object } } } }
 *     responses:
 *       201: { description: 求婚请求已发送 }
 *       400: { description: 参数错误 }
 */
router.post('/propose', marriageController.propose);

/**
 * @openapi
 * /marriage/accept/{id}:
 *   post:
 *     tags: [Marriage]
 *     summary: 接受求婚
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 已接受求婚，结为伴侣 }
 *       404: { description: 求婚记录不存在 }
 */
router.post('/accept/:id', marriageController.accept);

/**
 * @openapi
 * /marriage/decline/{id}:
 *   post:
 *     tags: [Marriage]
 *     summary: 拒绝求婚
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 已拒绝求婚 }
 *       404: { description: 求婚记录不存在 }
 */
router.post('/decline/:id', marriageController.decline);

/**
 * @openapi
 * /marriage/divorce/{id}:
 *   post:
 *     tags: [Marriage]
 *     summary: 离婚
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 已离婚 }
 *       404: { description: 婚姻记录不存在 }
 */
router.post('/divorce/:id', marriageController.divorce);

/**
 * @openapi
 * /marriage/interact/{id}:
 *   post:
 *     tags: [Marriage]
 *     summary: 伴侣互动
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 互动成功，亲密度增加 }
 *       404: { description: 婚姻记录不存在 }
 */
router.post('/interact/:id', marriageController.interact);

/**
 * @openapi
 * /marriage/incubate/{id}:
 *   post:
 *     tags: [Marriage]
 *     summary: 培育伴侣蛋
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       201: { description: 培育请求已提交 }
 *       404: { description: 婚姻记录不存在 }
 */
router.post('/incubate/:id', marriageController.incubate);

/**
 * @openapi
 * /marriage/hatch/{eggId}:
 *   post:
 *     tags: [Marriage]
 *     summary: 孵化伴侣蛋
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: eggId, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 孵化成功 }
 *       404: { description: 蛋不存在 }
 */
router.post('/hatch/:eggId', marriageController.hatch);

/**
 * @openapi
 * /marriage/my/marriage:
 *   get:
 *     tags: [Marriage]
 *     summary: 获取我的婚姻信息
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: 婚姻信息 }
 */
router.get('/my/marriage', marriageController.myMarriage);

/**
 * @openapi
 * /marriage/my/eggs:
 *   get:
 *     tags: [Marriage]
 *     summary: 获取我的伴侣蛋列表
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: 蛋列表 }
 */
router.get('/my/eggs', marriageController.myEggs);

module.exports = router;
