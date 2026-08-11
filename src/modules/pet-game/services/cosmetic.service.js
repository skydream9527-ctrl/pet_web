const { Cosmetic, PetCosmetic, Pet, CosmeticSet } = require('../models');
const { sequelize } = require('../../../config/database');
const { Op } = require('sequelize');

class CosmeticService {
  // 获取装扮列表（商城）
  async getCosmeticList(filters = {}) {
    const where = { status: 1 };
    if (filters.slot) where.slot = filters.slot;
    if (filters.category) where.category = filters.category;
    if (filters.rarity) where.rarity = filters.rarity;
    return Cosmetic.findAll({ where, order: [['price', 'ASC']] });
  }

  // 装扮详情
  async getCosmeticDetail(cosmeticId) {
    return Cosmetic.findByPk(cosmeticId);
  }

  // 购买装扮
  async purchase(userId, petId, cosmeticId) {
    const transaction = await sequelize.transaction();
    try {
      const pet = await Pet.findOne({
        where: { id: petId, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!pet) throw { code: 7107, message: '宠物不存在或不属于您' };

      const cosmetic = await Cosmetic.findByPk(cosmeticId, { transaction });
      if (!cosmetic || cosmetic.status !== 1) {
        throw { code: 7301, message: '装扮不存在或已下架' };
      }

      // 等级要求
      if (pet.level < cosmetic.requireLevel) {
        throw { code: 7105, message: `等级不足，需要 ${cosmetic.requireLevel} 级` };
      }

      // 检查是否已拥有
      const existing = await PetCosmetic.findOne({
        where: { petId, cosmeticId },
        transaction,
      });
      if (existing) {
        throw { code: 7302, message: '已拥有该装扮' };
      }

      // 扣金币
      if (parseFloat(pet.coins) < parseFloat(cosmetic.price)) {
        throw { code: 7001, message: '金币不足' };
      }
      await pet.update(
        { coins: parseFloat(pet.coins) - parseFloat(cosmetic.price) },
        { transaction }
      );

      // 入库
      const ownership = await PetCosmetic.create(
        {
          petId,
          cosmeticId,
          isEquipped: false,
          obtainedAt: new Date(),
          source: 'shop',
        },
        { transaction }
      );

      await transaction.commit();
      return { ownership };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  // 装备装扮
  async equip(userId, petId, petCosmeticId) {
    const transaction = await sequelize.transaction();
    try {
      const ownership = await PetCosmetic.findByPk(petCosmeticId, {
        include: [{ model: Pet }, { model: Cosmetic, as: 'cosmetic' }],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!ownership) throw { code: 7303, message: '装扮记录不存在' };
      if (ownership.Pet.userId !== userId) {
        throw { code: 7107, message: '宠物不存在或不属于您' };
      }

      // 同部位只能装备一个，先卸下同部位已装备的
      const sameSlotEquipped = await PetCosmetic.findAll({
        where: { petId, isEquipped: true },
        include: [{ model: Cosmetic, as: 'cosmetic', where: { slot: ownership.cosmetic.slot } }],
        transaction,
      });
      for (const item of sameSlotEquipped) {
        await item.update({ isEquipped: false, equippedAt: null }, { transaction });
      }

      // 装备当前
      await ownership.update(
        { isEquipped: true, equippedAt: new Date() },
        { transaction }
      );

      await transaction.commit();
      return { success: true };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  // 卸下装扮
  async unequip(userId, petCosmeticId) {
    const ownership = await PetCosmetic.findByPk(petCosmeticId, {
      include: [{ model: Pet }],
    });
    if (!ownership) throw { code: 7303, message: '装扮记录不存在' };
    if (ownership.Pet.userId !== userId) {
      throw { code: 7107, message: '宠物不存在或不属于您' };
    }
    await ownership.update({ isEquipped: false, equippedAt: null });
    return { success: true };
  }

  // 我的装扮
  async getMyCosmetics(petId, onlyEquipped = false) {
    const where = { petId };
    if (onlyEquipped) where.isEquipped = true;
    return PetCosmetic.findAll({
      where,
      include: [{ model: Cosmetic, as: 'cosmetic' }],
      order: [['isEquipped', 'DESC'], ['obtainedAt', 'DESC']],
    });
  }

  // 装备效果汇总（给属性计算用）
  async getEquippedEffects(petId, transaction) {
    const equipped = await PetCosmetic.findAll({
      where: { petId, isEquipped: true },
      include: [{ model: Cosmetic, as: 'cosmetic' }],
      transaction,
    });
    const effects = {
      mood: 0, satiety: 0, stamina: 0, cleanliness: 0,
      force: 0, intelligence: 0, charm: 0,
      battlePowerBonus: 0,
    };
    for (const item of equipped) {
      if (item.cosmetic && item.cosmetic.effect) {
        const eff = item.cosmetic.effect;
        if (eff.mood) effects.mood += eff.mood;
        if (eff.satiety) effects.satiety += eff.satiety;
        if (eff.stamina) effects.stamina += eff.stamina;
        if (eff.cleanliness) effects.cleanliness += eff.cleanliness;
        if (eff.force) effects.force += eff.force;
        if (eff.intelligence) effects.intelligence += eff.intelligence;
        if (eff.charm) effects.charm += eff.charm;
        if (eff.battlePowerBonus) effects.battlePowerBonus += eff.battlePowerBonus;
      }
    }

    // 套装加成
    const { bonuses, activated } = await this._getSetBonuses(petId, transaction);
    Object.keys(bonuses).forEach(k => { effects[k] += bonuses[k]; });

    return { effects, activatedSets: activated, totalCount: equipped.length };
  }

  /**
   * 计算已激活的套装加成
   * @param {number} petId
   * @param {Object} transaction
   * @returns {Promise<{bonuses: Object, activated: Array}>}
   */
  async _getSetBonuses(petId, transaction) {
    const equipped = await PetCosmetic.findAll({
      where: { petId, isEquipped: true },
      include: [{ model: Cosmetic, as: 'cosmetic' }],
      transaction,
    });

    // 按 setId 分组统计数量
    const setCounts = {};
    for (const item of equipped) {
      const setId = item.cosmetic && item.cosmetic.setId;
      if (setId) {
        setCounts[setId] = (setCounts[setId] || 0) + 1;
      }
    }

    // 计算激活的套装特效
    const bonuses = {
      mood: 0, satiety: 0, stamina: 0, cleanliness: 0,
      force: 0, intelligence: 0, charm: 0,
      battlePowerBonus: 0,
    };
    const activated = [];

    for (const [setId, count] of Object.entries(setCounts)) {
      const setDef = await CosmeticSet.findByPk(setId, { transaction });
      if (!setDef) continue;

      const tiers = setDef.tiers || {};
      // 取当前数量能触发的最高档位
      const tierNums = Object.keys(tiers).map(Number).sort((a, b) => b - a);
      for (const tier of tierNums) {
        if (count >= tier) {
          const t = tiers[tier];
          Object.keys(bonuses).forEach(k => {
            if (t[k]) bonuses[k] += t[k];
          });
          activated.push({
            setId,
            setName: setDef.name,
            tier,
            count,
            effect: t,
            desc: t.desc || `${setDef.name} ${tier}件套激活`,
          });
          break; // 同套装只触发最高档位
        }
      }
    }

    return { bonuses, activated };
  }

  // 套装库列表
  async getSetList(filters = {}) {
    const where = { status: 1 };
    if (filters.rarity) where.rarity = filters.rarity;
    return CosmeticSet.findAll({
      where,
      include: [{ model: Cosmetic, as: 'cosmetics' }],
      order: [['rarity', 'ASC']],
    });
  }

  // 套装详情
  async getSetDetail(setId) {
    return CosmeticSet.findByPk(setId, {
      include: [{ model: Cosmetic, as: 'cosmetics' }],
    });
  }

  // 我的已激活套装
  async getMyActivatedSets(petId) {
    const { activatedSets } = await this.getEquippedEffects(petId);
    return activatedSets;
  }

  // 试穿预览（不修改 DB）
  async preview(petId, cosmeticIds = []) {
    if (cosmeticIds.length === 0) {
      return { effects: {}, activatedSets: [], totalCount: 0 };
    }
    if (cosmeticIds.length > 9) {
      throw { code: 7304, message: '试穿装扮数量不能超过 9 件' };
    }
    const cosmetics = await Cosmetic.findAll({
      where: { id: { [Op.in]: cosmeticIds }, status: 1 },
    });

    // 单品聚合
    const effects = {
      mood: 0, satiety: 0, stamina: 0, cleanliness: 0,
      force: 0, intelligence: 0, charm: 0,
      battlePowerBonus: 0,
    };
    for (const c of cosmetics) {
      if (c.effect) {
        const eff = c.effect;
        Object.keys(effects).forEach(k => {
          if (eff[k]) effects[k] += eff[k];
        });
      }
    }

    // 模拟套装激活
    const setCounts = {};
    for (const c of cosmetics) {
      if (c.setId) {
        setCounts[c.setId] = (setCounts[c.setId] || 0) + 1;
      }
    }
    const activated = [];
    for (const [setId, count] of Object.entries(setCounts)) {
      const setDef = await CosmeticSet.findByPk(setId);
      if (!setDef) continue;
      const tiers = setDef.tiers || {};
      const tierNums = Object.keys(tiers).map(Number).sort((a, b) => b - a);
      for (const tier of tierNums) {
        if (count >= tier) {
          const t = tiers[tier];
          Object.keys(effects).forEach(k => {
            if (t[k]) effects[k] += t[k];
          });
          activated.push({
            setId, setName: setDef.name, tier, count, effect: t,
            desc: t.desc || `${setDef.name} ${tier}件套激活`,
          });
          break;
        }
      }
    }

    return { effects, activatedSets: activated, totalCount: cosmetics.length };
  }
}

module.exports = new CosmeticService();
