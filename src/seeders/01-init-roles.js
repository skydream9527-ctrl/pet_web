const { Role } = require('../models');

async function initRoles() {
  const roles = [
    {
      name: 'user',
      display_name: '普通用户',
      description: '浏览商品、下单、管理个人信息',
    },
    {
      name: 'merchant',
      display_name: '商家',
      description: '商品管理、订单处理、数据查看',
    },
    {
      name: 'operator',
      display_name: '运营',
      description: '用户管理、内容审核、数据统计',
    },
    {
      name: 'admin',
      display_name: '超级管理员',
      description: '所有权限、系统配置、角色权限管理',
    },
  ];

  const results = [];
  for (const roleData of roles) {
    const [role, created] = await Role.findOrCreate({
      where: { name: roleData.name },
      defaults: roleData,
    });
    results.push({ role, created });
  }
  console.log(`Roles initialized: ${results.length}`);
  return results;
}

module.exports = initRoles;
