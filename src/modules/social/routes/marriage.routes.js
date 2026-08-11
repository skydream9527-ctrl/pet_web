const express = require('express');
const router = express.Router();
const authMiddleware = require('../../../middlewares/auth');
const marriageController = require('../controllers/marriage.controller');

router.use(authMiddleware());

router.post('/propose', marriageController.propose);
router.post('/accept/:id', marriageController.accept);
router.post('/decline/:id', marriageController.decline);
router.post('/divorce/:id', marriageController.divorce);
router.post('/interact/:id', marriageController.interact);
router.post('/incubate/:id', marriageController.incubate);
router.post('/hatch/:eggId', marriageController.hatch);
router.get('/my/marriage', marriageController.myMarriage);
router.get('/my/eggs', marriageController.myEggs);

module.exports = router;
