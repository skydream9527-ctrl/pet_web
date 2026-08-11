const express = require('express');
const router = express.Router();
const petController = require('../controllers/pet.controller');
const authMiddleware = require('../../../middlewares/auth');
const { validate } = require('../../../middlewares/validator');
const { adoptSchema, updateAppearanceSchema } = require('../validators/pet.validator');

/**
 * @openapi
 * /pets/species:
 *   get:
 *     tags: [Pet]
 *     summary: 获取物种列表
 *     security: []
 *     responses:
 *       200: { description: 物种列表 }
 */
router.get('/species', petController.getSpecies);

/**
 * @openapi
 * /pets/species/{id}:
 *   get:
 *     tags: [Pet]
 *     summary: 获取物种详情
 *     security: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 物种详情 }
 *       404: { description: 物种不存在 }
 */
router.get('/species/:id', petController.getSpeciesDetail);

// 需登录
router.use(authMiddleware());

/**
 * @openapi
 * /pets:
 *   get:
 *     tags: [Pet]
 *     summary: 获取我的宠物列表
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: 宠物列表 }
 */
router.get('/', petController.getMyPets);

/**
 * @openapi
 * /pets/{id}:
 *   get:
 *     tags: [Pet]
 *     summary: 获取宠物详情
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 宠物详情 }
 *       404: { description: 宠物不存在 }
 */
router.get('/:id', petController.getPet);

/**
 * @openapi
 * /pets/adopt:
 *   post:
 *     tags: [Pet]
 *     summary: 领养宠物
 *     security: [{ bearerAuth: [] }]
 *     requestBody: { required: true, content: { application/json: { schema: { type: object } } } }
 *     responses:
 *       201: { description: 领养成功 }
 *       400: { description: 参数错误 }
 */
router.post('/adopt', validate(adoptSchema), petController.adopt);

/**
 * @openapi
 * /pets/{id}/appearance:
 *   put:
 *     tags: [Pet]
 *     summary: 更新宠物外观
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 更新成功 }
 *       404: { description: 宠物不存在 }
 */
router.put('/:id/appearance', validate(updateAppearanceSchema), petController.updateAppearance);

/**
 * @openapi
 * /pets/{id}:
 *   delete:
 *     tags: [Pet]
 *     summary: 放生/删除宠物
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 删除成功 }
 *       404: { description: 宠物不存在 }
 */
router.delete('/:id', petController.deletePet);

module.exports = router;
