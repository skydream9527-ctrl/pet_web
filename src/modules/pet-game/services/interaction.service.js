const { Pet } = require('../models');
const { UserItem, Product } = require('../../shop/models');
const { sequelize } = require('../../../config/database');
const { Op } = require('sequelize');

async function feed(userId, petId, productId) {
  const transaction = await sequelize.transaction();
  try {
    // 1. 锁定宠物行
    const pet = await Pet.findOne({
      where: { id: petId, userId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!pet) {
      throw { code: 7107, message: '宠物不存在或不属于您' };
    }

    // 2. 查找库存物品（含商品信息，加行锁）
    const userItem = await UserItem.findOne({
      where: { userId, productId },
      include: [{ model: Product, as: 'product' }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!userItem || userItem.quantity <= 0) {
      throw { code: 7002, message: '库存不足' };
    }

    // 3. 校验商品类型
    if (userItem.product.type !== 'food') {
      throw { code: 7003, message: '该物品不是食物' };
    }

    // 4. 原子扣库存
    const [affectedCount] = await UserItem.update(
      { quantity: sequelize.literal('quantity - 1') },
      { where: { id: userItem.id, quantity: { [Op.gt]: 0 } }, transaction }
    );
    if (affectedCount === 0) {
      throw { code: 7002, message: '库存不足' };
    }

    // 查询物种基础属性
    const { PetSpecies } = require('../models');
    const species = await PetSpecies.findByPk(pet.speciesId, { transaction });

    // 5. 加饱食度
    const effect = userItem.product.effect || {};
    const recovery = effect.value || 10;
    const oldSatiety = pet.satiety;
    const maxSatiety = (species && species.baseStats && species.baseStats.maxSatiety) || 100;
    const newSatiety = Math.min(maxSatiety, oldSatiety + recovery);
    const actualRecovery = newSatiety - oldSatiety;

    await pet.update(
      {
        satiety: newSatiety,
        lastFedAt: new Date(),
      },
      { transaction }
    );

    await transaction.commit();
    return { pet, recovered: recovery, actualRecovery };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

async function play(userId, petId, productId) {
  const transaction = await sequelize.transaction();
  try {
    // 1. 锁定宠物行
    const pet = await Pet.findOne({
      where: { id: petId, userId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!pet) {
      throw { code: 7107, message: '宠物不存在或不属于您' };
    }

    // 2. 查找库存物品（含商品信息，加行锁）
    const userItem = await UserItem.findOne({
      where: { userId, productId },
      include: [{ model: Product, as: 'product' }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!userItem || userItem.quantity <= 0) {
      throw { code: 7002, message: '库存不足' };
    }

    // 3. 校验商品类型
    if (userItem.product.type !== 'toy') {
      throw { code: 7003, message: '该物品不是玩具' };
    }

    // 4. 原子扣库存
    const [affectedCount] = await UserItem.update(
      { quantity: sequelize.literal('quantity - 1') },
      { where: { id: userItem.id, quantity: { [Op.gt]: 0 } }, transaction }
    );
    if (affectedCount === 0) {
      throw { code: 7002, message: '库存不足' };
    }

    // 查询物种基础属性
    const { PetSpecies } = require('../models');
    const species = await PetSpecies.findByPk(pet.speciesId, { transaction });

    // 5. 加心情
    const effect = userItem.product.effect || {};
    const recovery = effect.value || 10;
    const oldMood = pet.mood;
    const maxMood = (species && species.baseStats && species.baseStats.maxMood) || 100;
    const newMood = Math.min(maxMood, oldMood + recovery);
    const actualRecovery = newMood - oldMood;

    await pet.update(
      {
        mood: newMood,
        lastPlayedAt: new Date(),
      },
      { transaction }
    );

    await transaction.commit();
    return { pet, recovered: recovery, actualRecovery };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

module.exports = { feed, play };
