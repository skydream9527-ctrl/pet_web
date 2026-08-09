const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const authMiddleware = require('../../../middlewares/auth');
const { validate } = require('../../../middlewares/validator');
const { createOrderSchema } = require('../validators/product.validator');

router.use(authMiddleware());
router.get('/', orderController.getMyOrders);
router.get('/:id', orderController.getOrder);
router.post('/', validate(createOrderSchema), orderController.createOrder);

module.exports = router;
