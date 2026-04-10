const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const userValidator = require('../validators/user.validator');
const { validate } = require('../middlewares/validator');
const authMiddleware = require('../middlewares/auth');

router.use(authMiddleware());

router.get('/profile', userController.getProfile);
router.put('/profile', validate(userValidator.updateProfileSchema), userController.updateProfile);
router.put('/password', validate(userValidator.updatePasswordSchema), userController.updatePassword);
router.delete('/account', userController.deleteAccount);

router.get('/addresses', userController.getAddresses);
router.post('/addresses', validate(userValidator.addressSchema), userController.createAddress);
router.put('/addresses/:id', validate(userValidator.addressSchema), userController.updateAddress);
router.delete('/addresses/:id', userController.deleteAddress);
router.put('/addresses/:id/default', userController.setDefaultAddress);

router.get('/favorites', userController.getFavorites);
router.post('/favorites', userController.addFavorite);
router.delete('/favorites/:productId', userController.removeFavorite);

router.get('/history', userController.getHistory);
router.delete('/history', userController.clearHistory);

module.exports = router;
