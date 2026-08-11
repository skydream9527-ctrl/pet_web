const express = require('express');
const router = express.Router();
const jobController = require('../controllers/job.controller');
const authMiddleware = require('../../../middlewares/auth');

router.get('/', jobController.list);
router.get('/:id', jobController.detail);

router.use(authMiddleware());

router.post('/start', jobController.start);
router.get('/my/records', jobController.myRecords);
router.post('/records/:id/claim', jobController.claim);
router.post('/records/:id/cancel', jobController.cancel);

module.exports = router;
