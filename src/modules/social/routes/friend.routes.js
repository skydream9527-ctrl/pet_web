const express = require('express');
const router = express.Router();
const authMiddleware = require('../../../middlewares/auth');
const friendController = require('../controllers/friend.controller');

router.use(authMiddleware());

router.get('/', friendController.list);
router.post('/request', friendController.sendRequest);
router.post('/accept/:id', friendController.accept);
router.post('/decline/:id', friendController.decline);
router.post('/block/:id', friendController.block);

router.post('/visit', friendController.visit);
router.post('/feed', friendController.feed);
router.post('/photo', friendController.photo);
router.get('/history', friendController.history);
router.post('/hire', friendController.hire);

module.exports = router;
