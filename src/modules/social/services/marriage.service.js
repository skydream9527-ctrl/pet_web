const { Marriage, PetEgg, Friendship } = require('../models');
const { Pet, User } = require('../../../models');
const { PetSpecies } = require('../../pet-game/models');
const { sequelize } = require('../../../config/database');
const { Op } = require('sequelize');

class MarriageService {
  /**
   * 求婚
   */
  async propose(userId, proposerPetId, targetPetId, ringId = null) {
    const transaction = await sequelize.transaction();
    try {
      // 校验求婚方宠物
      const proposerPet = await Pet.findOne({
        where: { id: proposerPetId, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!proposerPet) throw { code: 7107, message: '求婚宠物不存在或不属于您' };

      // 校验目标宠物
      const targetPet = await Pet.findByPk(targetPetId, { transaction });
      if (!targetPet) throw { code: 7501, message: '目标宠物不存在' };

      // 异性别校验
      if (!proposerPet.gender || !targetPet.gender) {
        throw { code: 7502, message: '宠物性别未设置' };
      }
      if (proposerPet.gender === targetPet.gender) {
        throw { code: 7503, message: '同性不能结婚（当前规则）' };
      }

      // 等级要求
      if (proposerPet.level < 15 || targetPet.level < 15) {
        throw { code: 7105, message: '双方等级需达到 15 级' };
      }

      // 校验双方已有婚姻
      const existingMarriage = await Marriage.findOne({
        where: {
          [Op.or]: [
            { proposerPetId, status: 'married' },
            { targetPetId: proposerPetId, status: 'married' },
            { proposerPetId: targetPetId, status: 'married' },
            { targetPetId, status: 'married' },
          ],
        },
        transaction,
      });
      if (existingMarriage) {
        throw { code: 7504, message: '已有婚姻关系' };
      }

      // 检查代数间隔（隔代婚姻求婚方需 20 级以上，代差 <=3）
      const generationDiff = Math.abs(proposerPet.generation - targetPet.generation);
      if (generationDiff > 0) {
        if (proposerPet.level < 20) {
          throw { code: 7105, message: '隔代求婚需 20 级以上' };
        }
        if (generationDiff > 3) {
          throw { code: 7505, message: '代数间隔超过 3 代' };
        }
      }

      // 近亲校验（三代以内禁止结婚）
      const pedigreeService = require('./pedigree.service');
      const isKinship = await pedigreeService.isCloseRelative(proposerPetId, targetPetId, transaction);
      if (isKinship) {
        throw { code: 7517, message: '三代以内近亲禁止结婚' };
      }

      // 戒指处理（ringId 指向 Cosmetic 表，简化：ringId 可以 null 表示无戒指）
      let ringName = null;
      if (ringId) {
        // 从 Cosmetic 表读取戒指信息，简化：仅记录 ringId
        ringName = '求婚戒指';
      }

      const marriage = await Marriage.create({
        proposerPetId,
        targetPetId,
        ringId,
        ringName,
        loveValue: 0,
        status: 'proposing',
        generation: Math.max(proposerPet.generation, targetPet.generation),
      }, { transaction });

      await transaction.commit();
      return { marriage };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  /**
   * 接受求婚
   */
  async accept(userId, marriageId) {
    const transaction = await sequelize.transaction();
    try {
      const marriage = await Marriage.findByPk(marriageId, {
        include: [{ model: Pet, as: 'target' }],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!marriage) throw { code: 7506, message: '求婚记录不存在' };
      if (marriage.status !== 'proposing') {
        throw { code: 7507, message: '求婚已被处理' };
      }
      // 校验操作者是目标宠物的所有者
      if (marriage.target.userId !== userId) {
        throw { code: 7508, message: '只有被求婚方可以接受' };
      }

      await marriage.update({
        status: 'married',
        marriedAt: new Date(),
      }, { transaction });

      await transaction.commit();
      return { marriage };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  /**
   * 拒绝求婚
   */
  async decline(userId, marriageId) {
    const marriage = await Marriage.findByPk(marriageId, {
      include: [{ model: Pet, as: 'target' }, { model: Pet, as: 'proposer' }],
    });
    if (!marriage) throw { code: 7506, message: '求婚记录不存在' };
    if (marriage.status !== 'proposing') {
      throw { code: 7507, message: '求婚已被处理' };
    }
    if (marriage.target.userId !== userId && marriage.proposer.userId !== userId) {
      throw { code: 7508, message: '无权处理' };
    }
    await marriage.update({ status: 'declined' });
    return { success: true };
  }

  /**
   * 离婚
   */
  async divorce(userId, marriageId) {
    const transaction = await sequelize.transaction();
    try {
      const marriage = await Marriage.findByPk(marriageId, {
        include: [{ model: Pet, as: 'proposer' }, { model: Pet, as: 'target' }],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!marriage) throw { code: 7506, message: '婚姻记录不存在' };
      if (marriage.status !== 'married') {
        throw { code: 7509, message: '当前状态不可离婚' };
      }

      // 校验操作者是任一方所有者
      if (marriage.proposer.userId !== userId && marriage.target.userId !== userId) {
        throw { code: 7508, message: '无权处理' };
      }

      // 单方离婚需爱情值差距 >= 1000
      // 简化：双方同意或任一方即可

      await marriage.update({
        status: 'divorced',
        divorcedAt: new Date(),
      }, { transaction });

      // 双方魅力 -5（不低于 0）
      await marriage.proposer.update(
        { charm: Math.max(0, (marriage.proposer.charm || 0) - 5) },
        { transaction }
      );
      await marriage.target.update(
        { charm: Math.max(0, (marriage.target.charm || 0) - 5) },
        { transaction }
      );

      await transaction.commit();
      return { success: true };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  /**
   * 互动增加爱情值
   */
  async interact(userId, marriageId, action) {
    const transaction = await sequelize.transaction();
    try {
      const marriage = await Marriage.findByPk(marriageId, {
        include: [{ model: Pet, as: 'proposer' }, { model: Pet, as: 'target' }],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!marriage) throw { code: 7506, message: '婚姻记录不存在' };
      if (marriage.status !== 'married') {
        throw { code: 7510, message: '非婚姻状态' };
      }
      if (marriage.proposer.userId !== userId && marriage.target.userId !== userId) {
        throw { code: 7508, message: '无权操作' };
      }

      const loveGain = { date: 10, gift: 20, travel: 30 }[action] || 5;
      await marriage.update({
        loveValue: marriage.loveValue + loveGain,
      }, { transaction });

      await transaction.commit();
      return { loveValue: marriage.loveValue + loveGain };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  /**
   * 培育宠物蛋（仅 QMM 可操作）
   */
  async incubateEgg(userId, marriageId) {
    const transaction = await sequelize.transaction();
    try {
      const marriage = await Marriage.findByPk(marriageId, {
        include: [{ model: Pet, as: 'proposer' }, { model: Pet, as: 'target' }],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!marriage) throw { code: 7506, message: '婚姻记录不存在' };
      if (marriage.status !== 'married') {
        throw { code: 7510, message: '非婚姻状态' };
      }

      // 校验操作者是母方（target 或 proposer 中性别为 female 的）
      const femalePet = marriage.proposer.gender === 'female' ? marriage.proposer : marriage.target;
      if (femalePet.userId !== userId) {
        throw { code: 7511, message: '只有母方可以培育蛋' };
      }

      // 校验婚后 200 小时
      const marriedDuration = Date.now() - new Date(marriage.marriedAt).getTime();
      if (marriedDuration < 200 * 60 * 60 * 1000) {
        throw { code: 7512, message: '婚后需满 200 小时才可培育' };
      }

      // 校验一生 10 次生蛋机会
      const eggCount = await PetEgg.count({
        where: { marriageId },
        transaction,
      });
      if (eggCount >= 10) {
        throw { code: 7513, message: '已达到一生 10 次生蛋上限' };
      }

      // 生蛋数：爱情值越高蛋越多
      let eggNum;
      const loveValue = marriage.loveValue;
      if (loveValue < 50000) eggNum = 2;
      else if (loveValue < 100000) eggNum = 4;
      else eggNum = 6;

      // 确定父母物种（简化：母方物种）
      const motherSpeciesId = femalePet.speciesId;

      // 生成蛋
      const eggs = [];
      for (let i = 0; i < eggNum; i++) {
        // 遗传属性（父母天赋随机继承，简化：1-50 随机）
        const inheritedAttrs = {
          force: Math.floor(Math.random() * 50) + 1,
          intelligence: Math.floor(Math.random() * 50) + 1,
          charm: Math.floor(Math.random() * 50) + 1,
        };
        const gender = Math.random() > 0.5 ? 'male' : 'female';

        const egg = await PetEgg.create({
          parentIdA: marriage.proposerPetId,
          parentIdB: marriage.targetPetId,
          marriageId,
          generation: Math.max(marriage.proposer.generation, marriage.target.generation) + 1,
          gender,
          inheritedAttrs,
          speciesId: motherSpeciesId,
          hatchProgress: 0,
          status: 'incubating',
          hatchStartedAt: new Date(),
          ownerId: userId,
        }, { transaction });
        eggs.push(egg);
      }

      await transaction.commit();
      return { eggs, count: eggNum };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  /**
   * 孵化蛋（累计孵化进度）
   */
  async hatch(userId, eggId) {
    const transaction = await sequelize.transaction();
    try {
      const egg = await PetEgg.findByPk(eggId, {
        include: [{ model: PetSpecies, as: 'species' }],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!egg) throw { code: 7514, message: '蛋不存在' };
      if (egg.ownerId !== userId) {
        throw { code: 7515, message: '无权操作此蛋' };
      }
      if (egg.status !== 'incubating') {
        throw { code: 7516, message: '蛋不可孵化' };
      }

      // 累积孵化时间（简化：每次调用增加 25% 进度，需要 4 次完成）
      const newProgress = Math.min(100, egg.hatchProgress + 25);
      let hatched = false;
      let newPet = null;

      if (newProgress >= 100) {
        hatched = true;
        // 创建宠物
        const Pet = require('../../pet-game/models').Pet;
        newPet = await Pet.create({
          userId: egg.ownerId,
          speciesId: egg.speciesId,
          name: '新生宠物',
          level: 1,
          exp: 0,
          totalExp: 0,
          coins: 0,
          satiety: 80,
          mood: 80,
          stamina: 100,
          cleanliness: 80,
          health: 5,
          status: 'idle',
          generation: egg.generation,
          gender: egg.gender,
          // 应用遗传战力属性（L1 上限 15）
          force: Math.min(15, (egg.inheritedAttrs && egg.inheritedAttrs.force) || 5),
          intelligence: Math.min(15, (egg.inheritedAttrs && egg.inheritedAttrs.intelligence) || 5),
          charm: Math.min(15, (egg.inheritedAttrs && egg.inheritedAttrs.charm) || 5),
          // 记录出生蛋 ID（用于族谱追溯）
          originEggId: egg.id,
        }, { transaction });

        // 回写 hatchedPetId 到蛋记录
        await egg.update({
          hatchProgress: 100,
          status: 'hatched',
          hatchedAt: new Date(),
          hatchedPetId: newPet.id,
        }, { transaction });
      } else {
        await egg.update({ hatchProgress: newProgress }, { transaction });
      }

      await transaction.commit();
      return { progress: newProgress, hatched, pet: newPet };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  /**
   * 获取我的婚姻
   */
  async getMyMarriage(petId) {
    return Marriage.findOne({
      where: {
        [Op.or]: [{ proposerPetId: petId }, { targetPetId: petId }],
        status: 'married',
      },
      include: [{ model: Pet, as: 'proposer' }, { model: Pet, as: 'target' }],
    });
  }

  /**
   * 获取我的蛋
   */
  async getMyEggs(userId) {
    return PetEgg.findAll({
      where: { ownerId: userId },
      include: [
        { model: Pet, as: 'parentA' },
        { model: Pet, as: 'parentB' },
        { model: PetSpecies, as: 'species' },
      ],
      order: [['createdAt', 'DESC']],
    });
  }
}

module.exports = new MarriageService();
