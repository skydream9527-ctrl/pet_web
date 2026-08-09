const { Pet } = require('../models');
const inventoryService = require('../../shop/services/inventory.service');

async function feed(userId, petId, productId) {
  // 1. 校验宠物
  const pet = await Pet.findOne({ where: { id: petId, userId } });
  if (!pet) {
    const err = new Error('宠物不存在或不属于您');
    err.code = 7107;
    throw err;
  }

  // 2. 消耗库存（原子操作）
  const item = await inventoryService.consumeStock(userId, productId, 1);
  if (!item) {
    const err = new Error('库存不足');
    err.code = 7002;
    throw err;
  }

  // 3. 校验商品是食物类型
  const product = item.product;
  if (!product || product.type !== 'food' || !product.effect || product.effect.target !== 'satiety') {
    // 已消耗的库存回退
    await inventoryService.addStock(userId, productId, 1);
    const err = new Error('该商品不是食物');
    err.code = 7003;
    throw err;
  }

  // 4. 恢复饱食度
  const newSatiety = Math.min(100, pet.satiety + product.effect.value);
  await pet.update({
    satiety: newSatiety,
    lastFedAt: new Date(),
  });

  return { pet, recovered: product.effect.value, actualRecovery: newSatiety - pet.satiety + product.effect.value };
}

async function play(userId, petId, productId) {
  // 1. 校验宠物
  const pet = await Pet.findOne({ where: { id: petId, userId } });
  if (!pet) {
    const err = new Error('宠物不存在或不属于您');
    err.code = 7107;
    throw err;
  }

  // 2. 消耗库存
  const item = await inventoryService.consumeStock(userId, productId, 1);
  if (!item) {
    const err = new Error('库存不足');
    err.code = 7002;
    throw err;
  }

  // 3. 校验是玩具类型
  const product = item.product;
  if (!product || product.type !== 'toy' || !product.effect || product.effect.target !== 'mood') {
    await inventoryService.addStock(userId, productId, 1);
    const err = new Error('该商品不是玩具');
    err.code = 7003;
    throw err;
  }

  // 4. 恢复心情
  const newMood = Math.min(100, pet.mood + product.effect.value);
  await pet.update({
    mood: newMood,
    lastPlayedAt: new Date(),
  });

  return { pet, recovered: product.effect.value };
}

module.exports = { feed, play };
