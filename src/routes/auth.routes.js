const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authValidator = require('../validators/auth.validator');
const { validate } = require('../middlewares/validator');
const authMiddleware = require('../middlewares/auth');
const { loginLimiter } = require('../middlewares/rateLimiter');

router.post('/register', validate(authValidator.registerSchema), authController.register);
router.post('/login', loginLimiter, validate(authValidator.loginSchema), authController.login);
router.post('/logout', authMiddleware(), authController.logout);
router.post('/refresh-token', authMiddleware(), authController.refresh);
router.post('/forgot-password', validate(authValidator.forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(authValidator.resetPasswordSchema), authController.resetPassword);
router.get('/me', authMiddleware(), authController.getMe);

module.exports = router;
