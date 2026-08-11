const express = require('express');
const router = express.Router();
const cosmeticController = require('../controllers/cosmetic.controller');
const authMiddleware = require('../../../middlewares/auth');

// 公开：商城浏览
router.get('/', cosmeticController.list);
router.get('/sets', cosmeticController.getSetList);
router.get('/sets/:id', cosmeticController.getSetDetail);
router.get('/my-sets', authMiddleware(), cosmeticController.getMyActivatedSets);
router.get('/:id', cosmeticController.detail);

// 需登录
router.use(authMiddleware());

router.post('/purchase', cosmeticController.purchase);
router.post('/:id/equip', cosmeticController.equip);
router.post('/:id/unequip', cosmeticController.unequip);
router.get('/my/list', cosmeticController.my);
router.post('/preview', cosmeticController.preview);

module.exports = router;
