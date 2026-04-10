const { Permission, Role } = require('../models');

async function getPermissionsByRoles(roleNames) {
  const roles = await Role.findAll({
    where: { name: roleNames },
    include: [{ model: Permission, attributes: ['name'] }],
  });

  const permissions = new Set();
  roles.forEach((role) => {
    role.Permissions.forEach((perm) => {
      permissions.add(perm.name);
    });
  });

  return Array.from(permissions);
}

module.exports = { getPermissionsByRoles };
