/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: 用户登录
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: 登录成功
 *       401:
 *         description: 凭证错误
 */
const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authValidator = require('../validators/auth.validator');
const { validate } = require('../middlewares/validator');
const authMiddleware = require('../middlewares/auth');
const { loginLimiter, registerLimiter, forgotPasswordLimiter, loginAccountLimiter } = require('../middlewares/rateLimiter');

router.post('/register', registerLimiter, validate(authValidator.registerSchema), authController.register);
router.post('/login', loginLimiter, loginAccountLimiter(), validate(authValidator.loginSchema), authController.login);
router.post('/logout', authController.logout);
router.post('/refresh-token', validate(authValidator.refreshTokenSchema), authController.refresh);
router.post('/forgot-password', forgotPasswordLimiter, validate(authValidator.forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(authValidator.resetPasswordSchema), authController.resetPassword);
router.get('/me', authMiddleware(), authController.getMe);

module.exports = router;
