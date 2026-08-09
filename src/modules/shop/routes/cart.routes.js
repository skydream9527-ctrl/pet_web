const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cart.controller');
const authMiddleware = require('../../../middlewares/auth');

router.use(authMiddleware());
router.get('/items', cartController.getMyItems);

module.exports = router;
