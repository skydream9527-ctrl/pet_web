const { Permission, Role } = require('../models');
const { getClient } = require('../config/redis');

// M5: 角色-权限缓存
const ROLE_PERMS_CACHE_KEY = (roleKey) => `role_perms:${roleKey}`;
const ROLE_PERMS_CACHE_TTL = 10 * 60; // 10 分钟

async function getPermissionsByRoles(roleNames) {
  if (!roleNames || roleNames.length === 0) return [];

  const redisClient = getClient();
  const sortedRoles = [...roleNames].sort();
  const cacheKey = ROLE_PERMS_CACHE_KEY(sortedRoles.join(','));

  // 优先读缓存
  if (redisClient) {
    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {
      // ignore
    }
  }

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

  const result = Array.from(permissions);

  // 写入缓存
  if (redisClient) {
    try {
      await redisClient.set(cacheKey, JSON.stringify(result), {
        EX: ROLE_PERMS_CACHE_TTL,
      });
    } catch (e) {
      // ignore
    }
  }

  return result;
}

// 修改角色权限时调用，清空所有角色权限缓存
async function invalidateAllRolePermsCache() {
  const redisClient = getClient();
  if (!redisClient) return;
  try {
    const keys = await redisClient.keys('role_perms:*');
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
  } catch (e) {
    // ignore
  }
}

module.exports = { getPermissionsByRoles, invalidateAllRolePermsCache };
