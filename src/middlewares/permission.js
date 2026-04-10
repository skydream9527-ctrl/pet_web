const { error } = require('../utils/response');
const { getPermissionsByRoles } = require('../services/permission.service');

function requirePermission(...perms) {
  return async (req, res, next) => {
    if (!req.user) {
      return error(res, 1005, '未认证', 401);
    }

    if (req.user.roles.includes('admin')) {
      return next();
    }

    const userPerms = await getPermissionsByRoles(req.user.roles);
    const hasPermission = perms.some((p) => userPerms.includes(p));

    if (!hasPermission) {
      return error(res, 3001, '没有权限访问此资源', 403);
    }

    next();
  };
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return error(res, 1005, '未认证', 401);
    }

    const hasRole = roles.some((r) => req.user.roles.includes(r));
    if (!hasRole) {
      return error(res, 3001, '没有权限访问此资源', 403);
    }

    next();
  };
}

module.exports = { requirePermission, requireRole };
