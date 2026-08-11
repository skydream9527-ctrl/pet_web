const { UserItem, Product } = require('../models');
const { sequelize } = require('../../../config/database');

// 增加用户库存（购买时调用，支持事务参数）
async function addStock(userId, productId, quantity, transaction = null) {
  const options = transaction ? { transaction } : {};
  const [item, created] = await UserItem.findOrCreate({
    where: { userId, productId },
    defaults: { userId, productId, quantity: 0 },
    ...options,
  });
  await item.increment('quantity', { by: quantity, ...options });
  await item.reload(options);
  return item;
}

// 消费库存（喂食/玩耍时由养成域调用）
async function consumeStock(userId, productId, quantity = 1) {
  const item = await UserItem.findOne({
    where: { userId, productId },
    include: [{ model: Product, as: 'product' }],
  });
  if (!item || item.quantity < quantity) {
    return null;
  }
  // 原子扣减
  const [affectedCount] = await UserItem.update(
    { quantity: require('sequelize').literal(`quantity - ${quantity}`) },
    { where: { userId, productId, quantity: { [require('sequelize').Op.gte]: quantity } } }
  );
  if (affectedCount === 0) return null;
  await item.reload();
  return item;
}

// 查询用户库存
async function getUserInventory(userId) {
  return UserItem.findAll({
    where: { userId, quantity: { [require('sequelize').Op.gt]: 0 } },
    include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'type', 'image', 'effect', 'customization'] }],
    order: [['updatedAt', 'DESC']],
  });
}

module.exports = { addStock, consumeStock, getUserInventory };
