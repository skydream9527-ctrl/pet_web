const express = require('express');
const router = express.Router();
const taskController = require('../controllers/task.controller');
const authMiddleware = require('../../../middlewares/auth');
const { validate } = require('../../../middlewares/validator');
const { assignTaskSchema } = require('../validators/pet.validator');

// 公开：任务列表
router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTask);

// 需登录
router.use(authMiddleware());

router.post('/:id/assign', validate(assignTaskSchema), taskController.assign);
router.get('/:id/assignments', taskController.getAssignments);
router.post('/assignments/:id/claim', taskController.claim);
router.post('/assignments/:id/cancel', taskController.cancel);

module.exports = router;
