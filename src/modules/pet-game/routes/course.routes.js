const express = require('express');
const router = express.Router();
const courseController = require('../controllers/course.controller');
const authMiddleware = require('../../../middlewares/auth');

/**
 * @openapi
 * /courses:
 *   get:
 *     tags: [Course]
 *     summary: 获取课程列表
 *     security: []
 *     responses:
 *       200: { description: 课程列表 }
 */
router.get('/', courseController.list);

/**
 * @openapi
 * /courses/{id}:
 *   get:
 *     tags: [Course]
 *     summary: 获取课程详情
 *     security: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 课程详情 }
 *       404: { description: 课程不存在 }
 */
router.get('/:id', courseController.detail);

router.use(authMiddleware());

/**
 * @openapi
 * /courses/enroll:
 *   post:
 *     tags: [Course]
 *     summary: 报名课程
 *     security: [{ bearerAuth: [] }]
 *     requestBody: { required: true, content: { application/json: { schema: { type: object } } } }
 *     responses:
 *       201: { description: 报名成功 }
 *       400: { description: 参数错误 }
 */
router.post('/enroll', courseController.enroll);

/**
 * @openapi
 * /courses/study:
 *   post:
 *     tags: [Course]
 *     summary: 学习课程课时
 *     security: [{ bearerAuth: [] }]
 *     requestBody: { required: true, content: { application/json: { schema: { type: object } } } }
 *     responses:
 *       200: { description: 学习完成 }
 *       400: { description: 参数错误 }
 */
router.post('/study', courseController.study);

/**
 * @openapi
 * /courses/my/list:
 *   get:
 *     tags: [Course]
 *     summary: 我的课程列表
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: 我的课程列表 }
 */
router.get('/my/list', courseController.myList);

/**
 * @openapi
 * /courses/drop/{courseId}:
 *   delete:
 *     tags: [Course]
 *     summary: 退课
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: courseId, required: true, schema: { type: integer } }
 *     responses:
 *       200: { description: 退课成功 }
 *       404: { description: 报名记录不存在 }
 */
router.delete('/drop/:courseId', courseController.drop);

module.exports = router;
