const { Pet, PetSpecies } = require('../models');
const { User } = require('../../../models');
const inventoryService = require('../../shop/services/inventory.service');
const { sequelize } = require('../../../config/database');

const MAX_PETS_PER_USER = 5;

async function getSpeciesList() {
  return PetSpecies.findAll({
    where: { status: 1 },
    order: [['adoptCost', 'ASC'], ['id', 'ASC']],
  });
}

async function getSpeciesDetail(id) {
  return PetSpecies.findByPk(id);
}

async function getMyPets(userId) {
  const pets = await Pet.findAll({
    where: { userId },
    include: [{ model: PetSpecies, as: 'species' }],
    order: [['createdAt', 'ASC']],
  });
  return pets;
}

async function getPetDetail(userId, petId) {
  return Pet.findOne({
    where: { id: petId, userId },
    include: [{ model: PetSpecies, as: 'species' }],
  });
}

async function adoptPet(userId, { speciesId, name, appearance, petId }) {
  const t = await sequelize.transaction();
  try {
    // 1. 校验物种
    const species = await PetSpecies.findByPk(speciesId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!species || species.status !== 1) {
      await t.rollback();
      const err = new Error('物种不存在或已下架');
      err.code = 7101;
      throw err;
    }

    // 2. 校验领养上限
    const count = await Pet.count({ where: { userId }, transaction: t });
    if (count >= MAX_PETS_PER_USER) {
      await t.rollback();
      const err = new Error(`已达领养上限（${MAX_PETS_PER_USER} 只）`);
      err.code = 7102;
      throw err;
    }

    // 3. 扣金币（付费物种必须指定支付宠物并扣款；首只免费仅限 adoptCost=0 物种）
    if (species.adoptCost > 0) {
      if (!petId) {
        await t.rollback();
        const err = new Error('请指定主宠物支付领养费用');
        err.code = 7111;
        throw err;
      }
      const payerPet = await Pet.findOne({
        where: { id: petId, userId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!payerPet) {
        await t.rollback();
        const err = new Error('支付宠物不存在或不属于您');
        err.code = 7107;
        throw err;
      }
      if (parseFloat(payerPet.coins) < parseFloat(species.adoptCost)) {
        await t.rollback();
        const err = new Error('金币不足，无法支付领养费用');
        err.code = 7001;
        throw err;
      }
      await payerPet.update(
        { coins: parseFloat(payerPet.coins) - parseFloat(species.adoptCost) },
        { transaction: t }
      );
    }

    // 4. 创建宠物（使用 species.baseStats 初始化属性）
    const baseStats = species.baseStats || { maxSatiety: 100, maxMood: 100, maxStamina: 100, maxCleanliness: 100 };
    const initSatiety = Math.floor(baseStats.maxSatiety * 0.8);
    const initMood = Math.floor(baseStats.maxMood * 0.8);
    const initStamina = baseStats.maxStamina;
    const initCleanliness = Math.floor((baseStats.maxCleanliness || 100) * 0.8);

    const pet = await Pet.create({
      userId,
      speciesId,
      name,
      appearance: appearance || {},
      level: 1,
      exp: 0,
      totalExp: 0,
      coins: 100, // 初始金币
      satiety: initSatiety,
      mood: initMood,
      stamina: initStamina,
      cleanliness: initCleanliness,
      health: 5,
      status: 'idle',
      generation: 1,
      gender: Math.random() > 0.5 ? 'male' : 'female',
      // 初始战力属性
      force: 5,
      intelligence: 5,
      charm: 5,
    }, { transaction: t });

    await t.commit();
    return pet.reload({ include: [{ model: PetSpecies, as: 'species' }] });
  } catch (err) {
    throw err;
  }
}

async function updateAppearance(userId, petId, appearance, accessoryProductId) {
  const pet = await Pet.findOne({ where: { id: petId, userId } });
  if (!pet) {
    const err = new Error('宠物不存在或不属于您');
    err.code = 7107;
    throw err;
  }
  // 使用装饰品时消耗库存
  if (accessoryProductId) {
    const t = await sequelize.transaction();
    try {
      const item = await inventoryService.consumeStock(userId, accessoryProductId, 1);
      if (!item) {
        const err = new Error('装饰品库存不足或未拥有');
        err.code = 7003;
        throw err;
      }
      await pet.update({ appearance }, { transaction: t });
      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }
  } else {
    await pet.update({ appearance });
  }
  return pet;
}

async function deletePet(userId, petId) {
  const pet = await Pet.findOne({ where: { id: petId, userId } });
  if (!pet) return false;
  await pet.destroy();
  return true;
}

// 实时计算属性衰减（前端读取时使用）
function getRealtimeStats(pet) {
  const now = new Date();
  const lastUpdate = new Date(pet.updatedAt);

  // 离线判断：仅基于实际互动时间
  const lastInteraction = Math.max(
    pet.lastFedAt ? new Date(pet.lastFedAt).getTime() : 0,
    pet.lastPlayedAt ? new Date(pet.lastPlayedAt).getTime() : 0,
    pet.lastTaskAt ? new Date(pet.lastTaskAt).getTime() : 0
  );
  const isOffline = (now.getTime() - lastInteraction) > 60 * 60 * 1000; // 1小时
  const decayMultiplier = isOffline ? 2 : 1;

  const minutesPassed = Math.floor((now.getTime() - lastUpdate.getTime()) / (60 * 1000));
  const decayPerCycle = 2 * decayMultiplier; // 每 10 分钟衰减 2 * 倍率
  const cyclesPassed = Math.floor(minutesPassed / 10);
  const totalDecay = decayPerCycle * cyclesPassed;

  // 计算实时值（不低于 0）
  const satiety = Math.max(0, pet.satiety - totalDecay);
  const mood = Math.max(0, pet.mood - totalDecay);
  const cleanliness = Math.max(0, (pet.cleanliness !== undefined ? pet.cleanliness : 80) - totalDecay);

  // 体力恢复：仅 idle 宠物
  const staminaRecovery = pet.status === 'idle' ? 5 * cyclesPassed : 0;
  const stamina = Math.min(100, pet.stamina + staminaRecovery);

  return {
    pet,
    baseAttrs: { satiety, mood, stamina, cleanliness },
    maxAttrs: { maxSatiety: 100, maxMood: 100, maxStamina: 100 },
    battleAttrs: {
      force: pet.force,
      intelligence: pet.intelligence,
      charm: pet.charm,
      totalForce: pet.totalForce,
      battlePower: pet.battlePower,
      battleStats: pet.battleStats,
    },
    isOffline,
  };
}

module.exports = {
  getSpeciesList,
  getSpeciesDetail,
  getMyPets,
  getPetDetail,
  adoptPet,
  updateAppearance,
  deletePet,
  getRealtimeStats,
  MAX_PETS_PER_USER,
};
