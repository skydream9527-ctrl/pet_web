const { Pet, VirtualOpponent, BattleRecord } = require('../models');
const { sequelize } = require('../../../config/database');
const { Op } = require('sequelize');
const levelService = require('./level.service');
const cosmeticService = require('./cosmetic.service');
const { clampAttr } = require('../utils/attrCap');

class BattleService {
  /**
   * 匹配对手：根据 pet.battlePower ±10% 范围内随机选 3 个
   */
  async matchOpponent(petId) {
    const pet = await Pet.findByPk(petId);
    if (!pet) throw { code: 7107, message: '宠物不存在' };

    const basePower = pet.battlePower;
    const minPower = Math.floor(basePower * 0.9);
    const maxPower = Math.ceil(basePower * 1.1);

    const opponents = await VirtualOpponent.findAll({
      where: {
        powerLevel: { [Op.between]: [minPower, maxPower] },
        status: 1,
      },
      order: [sequelize.fn('RAND')],
      limit: 3,
    });

    // 如果匹配不到，回退到全量随机
    if (opponents.length === 0) {
      return VirtualOpponent.findAll({
        where: { status: 1 },
        order: [sequelize.fn('RAND')],
        limit: 3,
      });
    }
    return opponents;
  }

  /**
   * 获取含装扮加成的真实战力
   */
  async _getEffectiveBattlePower(pet, transaction) {
    const { effects } = await cosmeticService.getEquippedEffects(pet.id, transaction);
    const base = pet.battlePower;
    return base + (effects.battlePowerBonus || 0) + effects.force + effects.intelligence + effects.charm;
  }

  /**
   * 开始战斗
   */
  async startBattle(userId, petId, opponentId) {
    const transaction = await sequelize.transaction();
    try {
      const pet = await Pet.findOne({
        where: { id: petId, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!pet) throw { code: 7107, message: '宠物不存在或不属于您' };

      // 校验体力/饱食度
      if (pet.stamina < 20) throw { code: 7104, message: '体力不足，需 20 点' };
      if (pet.satiety < 30) throw { code: 7103, message: '饱食度过低' };

      const opponent = await VirtualOpponent.findByPk(opponentId, { transaction });
      if (!opponent || opponent.status !== 1) {
        throw { code: 7701, message: '对手不存在或已禁用' };
      }

      // 校验每日挑战次数（默认 10 次）
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayCount = await BattleRecord.count({
        where: {
          petId,
          foughtAt: { [Op.gte]: today },
        },
        transaction,
      });
      if (todayCount >= 10) {
        throw { code: 7703, message: '今日挑战次数已用完（10 次）' };
      }

      // 计算真实战力（含装扮加成）
      const petPower = await this._getEffectiveBattlePower(pet, transaction);
      const oppPower = opponent.powerLevel;
      const powerDiff = petPower - oppPower;

      // 胜率算法
      const baseRate = 0.5;
      const diffBonus = Math.max(-0.4, Math.min(0.4, powerDiff / 200));
      const winRate = Math.max(0.05, Math.min(0.95, baseRate + diffBonus - opponent.winRateBonus));

      const rand = Math.random();
      let result;
      if (rand < winRate) result = 'win';
      else if (rand < winRate + 0.2) result = 'draw';
      else result = 'lose';

      // 扣体力/饱食度
      await pet.update({
        stamina: Math.max(0, pet.stamina - 20),
        satiety: Math.max(0, pet.satiety - 10),
        lastTaskAt: new Date(),
      }, { transaction });

      // 更新战斗记录
      const stats = pet.battleStats || { win: 0, lose: 0, draw: 0, streak: 0, bestStreak: 0 };
      stats[result] = (stats[result] || 0) + 1;
      if (result === 'win') {
        stats.streak = (stats.streak || 0) + 1;
        stats.bestStreak = Math.max(stats.bestStreak || 0, stats.streak);
      } else if (result === 'lose') {
        stats.streak = 0;
      }

      // 奖励
      let coinsEarned = 0;
      let expEarned = 0;
      let attrGained = null;

      if (result === 'win') {
        coinsEarned = opponent.rewardCoins + stats.streak * 2;
        expEarned = opponent.rewardExp;
        await pet.increment('coins', { by: coinsEarned, transaction });
        await levelService.addExp(pet, expEarned, transaction);

        // 5% 概率获得战力加成
        if (Math.random() < 0.05 && opponent.rewardAttrBonus) {
          const b = opponent.rewardAttrBonus;
          attrGained = b;
          await pet.update({
            force: clampAttr(pet.force, b.force || 0, pet.level),
            intelligence: clampAttr(pet.intelligence, b.intelligence || 0, pet.level),
            charm: clampAttr(pet.charm, b.charm || 0, pet.level),
          }, { transaction });
        }
      } else if (result === 'draw') {
        coinsEarned = Math.floor(opponent.rewardCoins / 3);
        await pet.increment('coins', { by: coinsEarned, transaction });
      }
      // lose: 无奖励

      // 保存 battleStats
      await pet.update({ battleStats: stats }, { transaction });

      // 记录战斗
      const record = await BattleRecord.create({
        userId,
        petId,
        opponentId,
        result,
        petPower,
        oppPower,
        winRate,
        coinsEarned,
        expEarned,
        attrGained,
        streakAfter: stats.streak,
        foughtAt: new Date(),
      }, { transaction });

      await transaction.commit();
      return {
        result,
        record,
        coinsEarned,
        expEarned,
        attrGained,
        streak: stats.streak,
        battleStats: stats,
      };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  /**
   * 对手列表（支持按难度筛选）
   */
  async getOpponentList(filters = {}) {
    const where = { status: 1 };
    if (filters.difficulty) where.difficulty = filters.difficulty;
    return VirtualOpponent.findAll({
      where,
      order: [['powerLevel', 'ASC']],
    });
  }

  /**
   * 对手详情
   */
  async getOpponentDetail(opponentId) {
    return VirtualOpponent.findByPk(opponentId);
  }

  /**
   * 我的战斗记录
   */
  async getBattleRecords(userId, petId, limit = 20) {
    return BattleRecord.findAll({
      where: { userId, petId },
      include: [{ model: VirtualOpponent, as: 'opponent' }],
      order: [['foughtAt', 'DESC']],
      limit,
    });
  }

  /**
   * PVE 战力排行榜（按 bestStreak 排序）
   */
  async getLeaderboard(limit = 20) {
    const pets = await Pet.findAll({
      where: { status: 'idle' },
      order: [[sequelize.literal('JSON_EXTRACT(battle_stats, "$.bestStreak")'), 'DESC']],
      limit,
    });
    return pets;
  }
}

module.exports = new BattleService();
