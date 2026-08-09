/**
 * @openapi
 * /shop/products:
 *   get:
 *     tags: [Shop]
 *     summary: 获取商品列表
 *     parameters:
 *       - name: page
 *         in: query
 *         schema:
 *           type: integer
 *           default: 1
 *       - name: pageSize
 *         in: query
 *         schema:
 *           type: integer
 *           default: 10
 *       - name: keyword
 *         in: query
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: 商品列表
 *   post:
 *     tags: [Shop]
 *     summary: 创建商品（管理后台）
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               price:
 *                 type: number
 *               categoryId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: 创建成功
 *       401:
 *         description: 未授权
 */
const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller');
const { validate } = require('../../../middlewares/validator');
const authMiddleware = require('../../../middlewares/auth');
const { requireRole } = require('../../../middlewares/permission');
const { createProductSchema, updateProductSchema, productListQuerySchema } = require('../validators/product.validator');

// 公开接口
router.get('/categories', productController.getCategories);
router.get('/', validate(productListQuerySchema, 'query'), productController.getProducts);
router.get('/:id', productController.getProduct);

// 管理接口（需 merchant/admin 角色）
router.post('/', authMiddleware(), requireRole('merchant', 'admin'), validate(createProductSchema), productController.createProduct);
router.put('/:id', authMiddleware(), requireRole('merchant', 'admin'), validate(updateProductSchema), productController.updateProduct);
router.delete('/:id', authMiddleware(), requireRole('admin'), productController.deleteProduct);

module.exports = router;
