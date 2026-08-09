const { Permission } = require('../models');

async function initPermissions() {
  const permissions = [
    { name: 'user:read', description: '查看用户信息', module: 'user' },
    { name: 'user:create', description: '创建用户', module: 'user' },
    { name: 'user:update', description: '更新用户信息', module: 'user' },
    { name: 'user:delete', description: '删除用户', module: 'user' },
    { name: 'user:status', description: '修改用户状态', module: 'user' },
    { name: 'role:read', description: '查看角色信息', module: 'role' },
    { name: 'role:update', description: '更新角色信息', module: 'role' },
    { name: 'product:read', description: '查看商品', module: 'product' },
    { name: 'product:create', description: '创建商品', module: 'product' },
    { name: 'product:update', description: '更新商品', module: 'product' },
    { name: 'product:delete', description: '删除商品', module: 'product' },
    { name: 'order:read', description: '查看订单', module: 'order' },
    { name: 'order:update', description: '更新订单', module: 'order' },
    { name: 'order:cancel', description: '取消订单', module: 'order' },
    { name: 'stats:view', description: '查看统计数据', module: 'stats' },
    { name: 'stats:export', description: '导出数据', module: 'stats' },
    // 宠物养成权限
    { name: 'pet:read', description: '查看宠物', module: 'pet' },
    { name: 'pet:adopt', description: '领养宠物', module: 'pet' },
    { name: 'pet:update', description: '更新宠物形象', module: 'pet' },
    { name: 'pet:delete', description: '放弃宠物', module: 'pet' },
    { name: 'pet:feed', description: '喂食宠物', module: 'pet' },
    { name: 'pet:play', description: '陪宠物玩耍', module: 'pet' },
    { name: 'task:read', description: '查看任务', module: 'task' },
    { name: 'task:assign', description: '派遣任务', module: 'task' },
    { name: 'task:claim', description: '领取任务奖励', module: 'task' },
    // 电商扩展权限
    { name: 'shop:read', description: '浏览商品', module: 'shop' },
    { name: 'shop:buy', description: '购买商品', module: 'shop' },
    { name: 'shop:manage', description: '管理商品', module: 'shop' },
  ];

  const results = [];
  for (const permData of permissions) {
    const [permission, created] = await Permission.findOrCreate({
      where: { name: permData.name },
      defaults: permData,
    });
    results.push({ permission, created });
  }
  console.log(`Permissions initialized: ${results.length}`);
  return results;
}

module.exports = initPermissions;
