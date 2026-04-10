const express = require('express');
const router = express.Router();
const { apiLimiter } = require('../middlewares/rateLimiter');

router.use('/auth', require('./auth.routes'));
router.use('/user', require('./user.routes'));
router.use('/admin', require('./admin.routes'));
router.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

module.exports = router;
