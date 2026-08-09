const express = require('express');
const router = express.Router();
const petController = require('../controllers/pet.controller');
const authMiddleware = require('../../../middlewares/auth');
const { validate } = require('../../../middlewares/validator');
const { adoptSchema, updateAppearanceSchema } = require('../validators/pet.validator');

// 公开：物种
router.get('/species', petController.getSpecies);
router.get('/species/:id', petController.getSpeciesDetail);

// 需登录
router.use(authMiddleware());

router.get('/', petController.getMyPets);
router.get('/:id', petController.getPet);
router.post('/adopt', validate(adoptSchema), petController.adopt);
router.put('/:id/appearance', validate(updateAppearanceSchema), petController.updateAppearance);
router.delete('/:id', petController.deletePet);

module.exports = router;
