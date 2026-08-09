const express = require('express');
const router = express.Router();
const { apiLimiter } = require('../middlewares/rateLimiter');

// 全局限流：每 IP 每分钟最多 100 次请求
router.use(apiLimiter);

router.use('/auth', require('./auth.routes'));
router.use('/user', require('./user.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/shop', require('../modules/shop/routes/product.routes'));
router.use('/shop', require('../modules/shop/routes/cart.routes'));
router.use('/shop/orders', require('../modules/shop/routes/order.routes'));
router.use('/pets', require('../modules/pet-game/routes/pet.routes'));
router.use('/pets', require('../modules/pet-game/routes/interaction.routes'));
router.use('/tasks', require('../modules/pet-game/routes/task.routes'));
router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.get('/health/scheduler', (req, res) => {
  const scheduler = require('../modules/pet-game/services/scheduler.service');
  return res.json(scheduler.getStatus());
});

module.exports = router;
