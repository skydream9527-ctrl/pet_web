const express = require('express');
const router = express.Router();
const pedigreeController = require('../controllers/pedigree.controller');
const auth = require('../../../middlewares/auth');

router.use(auth());

// 族谱树
router.get('/:petId', pedigreeController.getPedigreeTree);

// 近亲判定
router.get('/:petId/kinship/:otherPetId', pedigreeController.checkKinship);

module.exports = router;
