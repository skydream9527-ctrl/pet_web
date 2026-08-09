const { Role, Permission, RolePermission } = require('../models');

async function initRolePermissions() {
  const rolePermissionMap = {
    admin: 'all',
    operator: [
      'user:read',
      'user:update',
      'product:read',
      'order:read',
      'order:update',
      'stats:view',
      'stats:export',
      'shop:read',
      'shop:manage',
      'pet:read',
      'task:read',
    ],
    merchant: [
      'product:read',
      'product:create',
      'product:update',
      'product:delete',
      'order:read',
      'order:update',
      'shop:read',
      'shop:buy',
      'shop:manage',
      'pet:read',
    ],
    user: [
      'product:read',
      'order:read',
      'order:update',
      'order:cancel',
      'pet:read',
      'pet:adopt',
      'pet:update',
      'pet:feed',
      'pet:play',
      'task:read',
      'task:assign',
      'task:claim',
      'shop:read',
      'shop:buy',
    ],
  };

  const allPermissions = await Permission.findAll();
  const roles = await Role.findAll();
  const results = [];

  for (const role of roles) {
    const permAssignment = rolePermissionMap[role.name];
    if (!permAssignment) continue;

    const targetPermissions =
      permAssignment === 'all'
        ? allPermissions
        : allPermissions.filter((p) => permAssignment.includes(p.name));

    for (const permission of targetPermissions) {
      const [, created] = await RolePermission.findOrCreate({
        where: { roleId: role.id, permissionId: permission.id },
      });
      results.push({ role: role.name, permission: permission.name, created });
    }
  }

  console.log(`Role-permission assignments initialized: ${results.length}`);
  return results;
}

module.exports = initRolePermissions;
