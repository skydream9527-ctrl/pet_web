const express = require('express');
const router = express.Router();
const interactionController = require('../controllers/interaction.controller');
const authMiddleware = require('../../../middlewares/auth');
const { validate } = require('../../../middlewares/validator');
const { feedSchema, playSchema } = require('../validators/pet.validator');

router.use(authMiddleware());
router.post('/:id/feed', validate(feedSchema), interactionController.feed);
router.post('/:id/play', validate(playSchema), interactionController.play);

module.exports = router;
