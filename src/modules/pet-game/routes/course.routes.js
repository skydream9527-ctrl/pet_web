const express = require('express');
const router = express.Router();
const courseController = require('../controllers/course.controller');
const authMiddleware = require('../../../middlewares/auth');

router.get('/', courseController.list);
router.get('/:id', courseController.detail);

router.use(authMiddleware());

router.post('/enroll', courseController.enroll);
router.post('/study', courseController.study);
router.get('/my/list', courseController.myList);
router.delete('/drop/:courseId', courseController.drop);

module.exports = router;
