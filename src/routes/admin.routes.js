const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const authMiddleware = require('../middlewares/auth');
const { requireRole } = require('../middlewares/permission');

router.use(authMiddleware());

router.get('/users', requireRole('admin', 'operator'), adminController.getUserList);
router.get('/users/:id', requireRole('admin', 'operator'), adminController.getUserDetail);
router.put('/users/:id/status', requireRole('admin'), adminController.updateUserStatus);
router.put('/users/:id/role', requireRole('admin'), adminController.updateUserRole);
router.get('/roles', requireRole('admin'), adminController.getRoles);
router.get('/roles/:id/permissions', requireRole('admin'), adminController.getRolePermissions);
router.put('/roles/:id/permissions', requireRole('admin'), adminController.updateRolePermissions);

module.exports = router;
