const { Op } = require('sequelize');
const { Pet } = require('../models');
const { logInfo, logError } = require('../../../utils/logger');

// 衰减配置
const DECAY_INTERVAL_MINUTES = 10;       // 每 10 分钟衰减一次
const DECAY_PER_CYCLE = 2;                // 每次衰减 2 点
const OFFLINE_THRESHOLD_MINUTES = 60;     // 超过 1 小时未互动视为离线
const OFFLINE_DECAY_MULTIPLIER = 2;       // 离线衰减速率 ×2

// 体力恢复
const STAMINA_RECOVERY_PER_CYCLE = 5;    // 每 10 分钟恢复 5 点
const STAMINA_MAX = 100;

// 心情惩罚
const MOOD_PENALTY_THRESHOLD = 20;       // mood < 20 时扣经验
const MOOD_PENALTY_EXP = 5;              // 每次扣 5 经验

/**
 * 执行属性衰减
 * - 计算每只宠物自上次更新以来经过的衰减周期数
 * - 活跃用户：每个周期衰减 2 点 satiety 和 mood
 * - 离线用户（超过 1 小时未互动）：衰减速率 ×2
 * - idle 宠物恢复体力
 * - cleanliness 与 satiety 同速衰减
 */
async function runDecayCycle() {
  const now = new Date();
  const cutoff = new Date(now.getTime() - DECAY_INTERVAL_MINUTES * 60 * 1000);

  // 查找需要衰减的宠物：updatedAt 在 cutoff 之前（即超过 10 分钟未更新）
  const pets = await Pet.findAll({
    where: {
      updatedAt: { [Op.lt]: cutoff },
      status: { [Op.ne]: 'sleeping' }, // 睡眠中的宠物不衰减
    },
  });

  let processedCount = 0;
  for (const pet of pets) {
    try {
      const lastUpdate = new Date(pet.updatedAt);
      const minutesPassed = Math.floor((now - lastUpdate) / (60 * 1000));
      const cyclesPassed = Math.floor(minutesPassed / DECAY_INTERVAL_MINUTES);
      if (cyclesPassed <= 0) continue;

      // 判断是否离线（任一互动时间超过 1 小时）
      const lastInteraction = Math.max(
        pet.lastFedAt ? new Date(pet.lastFedAt).getTime() : 0,
        pet.lastPlayedAt ? new Date(pet.lastPlayedAt).getTime() : 0,
        pet.lastTaskAt ? new Date(pet.lastTaskAt).getTime() : 0
      );
      const isOffline = (now.getTime() - lastInteraction) > OFFLINE_THRESHOLD_MINUTES * 60 * 1000;
      const decayMultiplier = isOffline ? OFFLINE_DECAY_MULTIPLIER : 1;
      const totalDecay = DECAY_PER_CYCLE * cyclesPassed * decayMultiplier;

      // 计算新属性值（不低于 0）
      const newSatiety = Math.max(0, pet.satiety - totalDecay);
      const newMood = Math.max(0, pet.mood - totalDecay);
      // 清洁度与饱食度同速衰减
      const currentCleanliness = pet.cleanliness !== undefined ? pet.cleanliness : 80;
      const newCleanliness = Math.max(0, currentCleanliness - totalDecay);

      // 体力恢复（仅 idle 宠物）
      let newStamina = pet.stamina;
      if (pet.status === 'idle') {
        const staminaRecovery = STAMINA_RECOVERY_PER_CYCLE * cyclesPassed;
        newStamina = Math.min(STAMINA_MAX, pet.stamina + staminaRecovery);
      }

      await pet.update({
        satiety: newSatiety,
        mood: newMood,
        cleanliness: newCleanliness,
        stamina: newStamina,
      });
      processedCount++;
    } catch (err) {
      logError(`Decay failed for pet ${pet.id}: ${err.message}`);
    }
  }

  if (processedCount > 0) {
    logInfo(`Decay cycle: processed ${processedCount} pets`);
  }
  return processedCount;
}

/**
 * 执行心情惩罚
 * - 每 30 分钟扫描 mood < 20 的宠物
 * - 扣除 5 经验（最低 0）
 */
async function runMoodPenalty() {
  const sadPets = await Pet.findAll({
    where: {
      mood: { [Op.lt]: MOOD_PENALTY_THRESHOLD },
      exp: { [Op.gt]: 0 },
    },
  });

  let penalizedCount = 0;
  for (const pet of sadPets) {
    try {
      const newExp = Math.max(0, pet.exp - MOOD_PENALTY_EXP);
      // 仅扣经验，不降级，避免数据丢失
      await pet.update({ exp: newExp });
      penalizedCount++;
    } catch (err) {
      logError(`Mood penalty failed for pet ${pet.id}: ${err.message}`);
    }
  }

  if (penalizedCount > 0) {
    logInfo(`Mood penalty: processed ${penalizedCount} pets`);
  }
  return penalizedCount;
}

module.exports = {
  runDecayCycle,
  runMoodPenalty,
  DECAY_INTERVAL_MINUTES,
};
