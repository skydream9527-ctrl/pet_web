const { Pet, PetSpecies } = require('../models');
const { User } = require('../../../models');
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

    // 3. 扣金币（如果有领养费用，从指定 petId 扣）
    if (species.adoptCost > 0) {
      if (!petId) {
        // 第一只宠物免费（不需要主宠物）
        const existingPets = await Pet.count({ where: { userId }, transaction: t });
        if (existingPets > 0) {
          await t.rollback();
          const err = new Error('请指定用于扣款的宠物 ID');
          err.code = 7111;
          throw err;
        }
      } else {
        const payerPet = await Pet.findOne({
          where: { id: petId, userId },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (!payerPet) {
          await t.rollback();
          const err = new Error('指定的扣款宠物不存在或不属于您');
          err.code = 7107;
          throw err;
        }
        if (payerPet.coins < species.adoptCost) {
          await t.rollback();
          const err = new Error('金币不足');
          err.code = 7001;
          throw err;
        }
        await payerPet.update({ coins: payerPet.coins - species.adoptCost }, { transaction: t });
      }
    }

    // 4. 创建宠物
    const baseStats = species.baseStats || { maxSatiety: 100, maxMood: 100, maxStamina: 100 };
    const pet = await Pet.create({
      userId,
      speciesId,
      name,
      appearance: appearance || {},
      level: 1,
      exp: 0,
      coins: 100, // 初始 100 金币
      satiety: 80,
      mood: 80,
      stamina: 100,
      status: 'idle',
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
  // TODO: 如果使用装饰品，需消耗库存（调用 shop.inventoryService.consumeStock）
  // 暂时直接更新形象
  await pet.update({ appearance });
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
  const now = Date.now();
  const lastUpdated = new Date(pet.updatedAt).getTime();
  const minutesPassed = Math.floor((now - lastUpdated) / (10 * 60 * 1000));
  const decayPerCycle = 2;
  const decay = minutesPassed * decayPerCycle;

  return {
    satiety: Math.max(0, pet.satiety - decay),
    mood: Math.max(0, pet.mood - decay),
    stamina: Math.min(100, pet.stamina + minutesPassed * 5), // 体力恢复
    moodState: pet.moodState,
    minutesSinceUpdate: minutesPassed,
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
