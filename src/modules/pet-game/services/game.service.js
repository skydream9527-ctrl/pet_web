const { MiniGame, GameRecord, Pet, User } = require('../models');
const { sequelize } = require('../../../config/database');
const { Op } = require('sequelize');
const levelService = require('./level.service');

class GameService {
  // 游戏列表
  async getGameList(filters = {}) {
    const where = { status: 1 };
    if (filters.type) where.type = filters.type;
    return MiniGame.findAll({ where, order: [['requireLevel', 'ASC']] });
  }

  // 游戏详情
  async getGameDetail(gameId) {
    return MiniGame.findByPk(gameId);
  }

  // 开始游戏（返回游戏配置，前端执行游戏逻辑后提交结果）
  async startGame(userId, petId, gameId) {
    const pet = await Pet.findOne({ where: { id: petId, userId } });
    if (!pet) throw { code: 7107, message: '宠物不存在或不属于您' };

    const game = await MiniGame.findByPk(gameId);
    if (!game || game.status !== 1) {
      throw { code: 7601, message: '游戏不存在或已关闭' };
    }

    // 校验等级
    if (pet.level < game.requireLevel) {
      throw { code: 7105, message: `等级不足，需要 ${game.requireLevel} 级` };
    }

    // 校验体力
    if (pet.stamina < game.staminaCost) {
      throw { code: 7104, message: '体力不足' };
    }

    // 校验饱食度
    if (pet.satiety < game.satietyCost) {
      throw { code: 7103, message: '饱食度过低' };
    }

    // 检查今日免费次数
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayRecords = await GameRecord.count({
      where: {
        petId,
        gameId,
        isFreePlay: true,
        playedAt: { [Op.gte]: today },
      },
    });

    const isFreePlay = todayRecords < game.dailyFreeLimit;

    return {
      game: {
        id: game.id,
        name: game.name,
        type: game.type,
        config: {
          staminaCost: game.staminaCost,
          satietyCost: game.satietyCost,
          rewardCoinsMin: game.rewardCoinsMin,
          rewardCoinsMax: game.rewardCoinsMax,
          rewardExpMin: game.rewardExpMin,
          rewardExpMax: game.rewardExpMax,
        },
      },
      isFreePlay,
      remainingFreePlays: Math.max(0, game.dailyFreeLimit - todayRecords),
    };
  }

  // 提交游戏结果
  async submitResult(userId, petId, gameId, { score, result }) {
    const transaction = await sequelize.transaction();
    try {
      const pet = await Pet.findOne({
        where: { id: petId, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!pet) throw { code: 7107, message: '宠物不存在或不属于您' };

      const game = await MiniGame.findByPk(gameId, { transaction });
      if (!game) throw { code: 7601, message: '游戏不存在' };

      // 检查今日免费次数
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayFreeCount = await GameRecord.count({
        where: {
          petId,
          gameId,
          isFreePlay: true,
          playedAt: { [Op.gte]: today },
        },
        transaction,
      });
      const isFreePlay = todayFreeCount < game.dailyFreeLimit;

      // 扣属性
      await pet.update(
        {
          stamina: Math.max(0, pet.stamina - game.staminaCost),
          satiety: Math.max(0, pet.satiety - game.satietyCost),
          cleanliness: Math.max(0, pet.cleanliness - game.cleanlinessCost),
          lastPlayedAt: new Date(),
        },
        { transaction }
      );

      // 计算奖励（基于结果和分数）
      let coinsEarned = 0;
      let expEarned = 0;
      if (result === 'win') {
        const coinRange = game.rewardCoinsMax - game.rewardCoinsMin;
        coinsEarned = game.rewardCoinsMin + Math.floor(Math.random() * (coinRange + 1));
        const expRange = game.rewardExpMax - game.rewardExpMin;
        expEarned = game.rewardExpMin + Math.floor(Math.random() * (expRange + 1));
      } else if (result === 'draw') {
        coinsEarned = Math.floor(game.rewardCoinsMin / 2);
        expEarned = Math.floor(game.rewardExpMin / 2);
      }
      // lose: 0 奖励

      // 非免费时扣金币（每次 10 元宝）
      if (!isFreePlay) {
        if (parseFloat(pet.coins) < 10) {
          throw { code: 7001, message: '金币不足，需要 10 元宝继续游戏' };
        }
        await pet.update(
          { coins: parseFloat(pet.coins) - 10 },
          { transaction }
        );
      }

      // 发放奖励
      if (coinsEarned > 0) {
        await pet.increment('coins', { by: coinsEarned, transaction });
      }
      if (expEarned > 0) {
        await levelService.addExp(pet, expEarned, transaction);
      }

      // 胜利时应用游戏战力加成
      let attrApplied = null;
      if (result === 'win') {
        const gameAttrBonus = game.attrBonus || {};
        if (gameAttrBonus.force || gameAttrBonus.intelligence || gameAttrBonus.charm) {
          const { clampAttr } = require('../utils/attrCap');
          const updateData = {};
          if (gameAttrBonus.force) {
            updateData.force = clampAttr(pet.force, gameAttrBonus.force, pet.level);
          }
          if (gameAttrBonus.intelligence) {
            updateData.intelligence = clampAttr(pet.intelligence, gameAttrBonus.intelligence, pet.level);
          }
          if (gameAttrBonus.charm) {
            updateData.charm = clampAttr(pet.charm, gameAttrBonus.charm, pet.level);
          }
          if (Object.keys(updateData).length > 0) {
            await pet.update(updateData, { transaction });
          }
          attrApplied = gameAttrBonus;
        }
      }

      // 记录
      const record = await GameRecord.create({
        userId,
        petId,
        gameId,
        score,
        result,
        coinsEarned,
        expEarned,
        attrGained: game.attrBonus,
        playedAt: new Date(),
        isFreePlay,
      }, { transaction });

      await transaction.commit();
      return {
        record,
        coinsEarned,
        expEarned,
        attrGained: game.attrBonus,
        attrApplied,
      };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  // 我的游戏记录
  async getMyRecords(userId, petId, limit = 20) {
    return GameRecord.findAll({
      where: { userId, petId },
      include: [{ model: MiniGame, as: 'game' }],
      order: [['playedAt', 'DESC']],
      limit,
    });
  }

  // 排行榜（按分数）
  async getLeaderboard(gameId, limit = 20) {
    return GameRecord.findAll({
      where: { gameId },
      include: [
        { model: User, attributes: ['id', 'nickname', 'avatar'] },
        { model: Pet, attributes: ['id', 'name', 'speciesId'] },
      ],
      order: [['score', 'DESC']],
      limit,
    });
  }
}

module.exports = new GameService();
