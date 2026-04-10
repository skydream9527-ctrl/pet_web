const { success, error, paginated } = require('../utils/response');
const { User, Role, UserRole, Permission, RolePermission } = require('../models');
const { Op } = require('sequelize');

async function getUserList(req, res) {
  try {
    const { page = 1, pageSize = 10, keyword, status } = req.query;
    const offset = (page - 1) * pageSize;

    const where = {};
    if (keyword) {
      where[Op.or] = [
        { email: { [Op.like]: `%${keyword}%` } },
        { nickname: { [Op.like]: `%${keyword}%` } },
      ];
    }
    if (status !== undefined) {
      where.status = Number(status);
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password'] },
      include: [{ model: Role, through: { attributes: [] } }],
      limit: Number(pageSize),
      offset: Number(offset),
      order: [['createdAt', 'DESC']],
    });

    const users = rows.map((u) => {
      const data = u.toJSON();
      data.roles = u.Roles ? u.Roles.map((r) => r.name) : [];
      return data;
    });

    return paginated(res, users, {
      total: count,
      page: Number(page),
      pageSize: Number(pageSize),
    });
  } catch (err) {
    return error(res, 6001, err.message);
  }
}

async function getUserDetail(req, res) {
  try {
    const { userId } = req.params;
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password'] },
      include: [{ model: Role, through: { attributes: [] } }],
    });

    if (!user) {
      return error(res, 6002, '用户不存在');
    }

    const data = user.toJSON();
    data.roles = user.Roles ? user.Roles.map((r) => r.name) : [];
    return success(res, data);
  } catch (err) {
    return error(res, 6003, err.message);
  }
}

async function updateUserStatus(req, res) {
  try {
    const { userId } = req.params;
    const { status } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return error(res, 6004, '用户不存在');
    }

    await user.update({ status: Number(status) });
    return success(res, { status: user.status }, '状态更新成功');
  } catch (err) {
    return error(res, 6005, err.message);
  }
}

async function updateUserRole(req, res) {
  try {
    const { userId } = req.params;
    const { roleIds } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return error(res, 6006, '用户不存在');
    }

    await UserRole.destroy({ where: { userId } });
    if (roleIds && roleIds.length > 0) {
      const records = roleIds.map((roleId) => ({ userId, roleId }));
      await UserRole.bulkCreate(records);
    }

    const roles = await Role.findAll({
      include: [
        {
          model: User,
          where: { id: userId },
          through: { attributes: [] },
        },
      ],
    });

    return success(res, { roles: roles.map((r) => r.name) }, '角色更新成功');
  } catch (err) {
    return error(res, 6007, err.message);
  }
}

async function getRoles(req, res) {
  try {
    const roles = await Role.findAll({
      order: [['createdAt', 'DESC']],
    });
    return success(res, roles);
  } catch (err) {
    return error(res, 6008, err.message);
  }
}

async function getRolePermissions(req, res) {
  try {
    const { roleId } = req.params;
    const role = await Role.findByPk(roleId, {
      include: [
        {
          model: Permission,
          through: { attributes: [] },
        },
      ],
    });

    if (!role) {
      return error(res, 6009, '角色不存在');
    }

    const data = role.toJSON();
    data.permissions = role.Permissions ? role.Permissions.map((p) => ({ id: p.id, name: p.name, code: p.code })) : [];
    return success(res, data);
  } catch (err) {
    return error(res, 6010, err.message);
  }
}

async function updateRolePermissions(req, res) {
  try {
    const { roleId } = req.params;
    const { permissionIds } = req.body;

    const role = await Role.findByPk(roleId);
    if (!role) {
      return error(res, 6011, '角色不存在');
    }

    await RolePermission.destroy({ where: { roleId } });
    if (permissionIds && permissionIds.length > 0) {
      const records = permissionIds.map((permissionId) => ({ roleId, permissionId }));
      await RolePermission.bulkCreate(records);
    }

    return success(res, null, '权限更新成功');
  } catch (err) {
    return error(res, 6012, err.message);
  }
}

module.exports = {
  getUserList,
  getUserDetail,
  updateUserStatus,
  updateUserRole,
  getRoles,
  getRolePermissions,
  updateRolePermissions,
};
