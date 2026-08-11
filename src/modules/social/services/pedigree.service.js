const { PetEgg } = require('../models');
const { Pet } = require('../../../models');
const { PetSpecies } = require('../../pet-game/models');
const { sequelize } = require('../../../config/database');
const { Op } = require('sequelize');

class PedigreeService {
  /**
   * 获取宠物的祖先链
   * @param {number} petId
   * @param {number} maxDepth 最大追溯深度（默认 3 代）
   * @param {Object} transaction
   * @returns {Promise<Map<number, number>>} ancestors: petId -> depth(1=父母,2=祖父母,3=曾祖)
   */
  async getAncestors(petId, maxDepth = 3, transaction) {
    const ancestors = new Map();
    const visited = new Set([petId]);
    await this._traverseAncestors(petId, 1, maxDepth, ancestors, transaction, visited);
    return ancestors;
  }

  async _traverseAncestors(petId, currentDepth, maxDepth, ancestors, transaction, visited) {
    if (currentDepth > maxDepth) return;

    // 通过 Pet.originEggId 快速找到出生蛋
    const pet = await Pet.findByPk(petId, {
      attributes: ['id', 'originEggId'],
      transaction,
    });
    if (!pet || !pet.originEggId) return;

    const egg = await PetEgg.findByPk(pet.originEggId, {
      attributes: ['parentIdA', 'parentIdB'],
      transaction,
    });
    if (!egg) return;

    // 加入父方
    if (!visited.has(egg.parentIdA)) {
      ancestors.set(egg.parentIdA, currentDepth);
      visited.add(egg.parentIdA);
      await this._traverseAncestors(egg.parentIdA, currentDepth + 1, maxDepth, ancestors, transaction, visited);
    }
    // 加入母方
    if (!visited.has(egg.parentIdB)) {
      ancestors.set(egg.parentIdB, currentDepth);
      visited.add(egg.parentIdB);
      await this._traverseAncestors(egg.parentIdB, currentDepth + 1, maxDepth, ancestors, transaction, visited);
    }
  }

  /**
   * 近亲校验：三代以内有共同祖先返回 true
   * 规则：depthA + depthB <= 3 视为近亲
   * @param {number} petIdA
   * @param {number} petIdB
   * @param {Object} transaction
   * @returns {Promise<boolean>}
   */
  async isCloseRelative(petIdA, petIdB, transaction) {
    // 同一只宠物
    if (petIdA === petIdB) return true;

    // 双向追溯祖先
    const [ancestorsA, ancestorsB] = await Promise.all([
      this.getAncestors(petIdA, 3, transaction),
      this.getAncestors(petIdB, 3, transaction),
    ]);

    // 同时检查对方本身（兄妹关系：A 的祖先包含 B 或 B 的祖先包含 A）
    if (ancestorsA.has(petIdB) || ancestorsB.has(petIdA)) {
      return true;
    }

    // 共同祖先判定
    for (const [ancestorId, depthA] of ancestorsA) {
      if (ancestorsB.has(ancestorId)) {
        const depthB = ancestorsB.get(ancestorId);
        // 共同祖先在双方代数之和 <= 3 算近亲
        if (depthA + depthB <= 3) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * 获取完整族谱树（用于前端族谱树展示）
   * @param {number} petId
   * @param {number} maxDepth
   * @param {Object} transaction
   * @returns {Promise<Object>} 嵌套树结构
   */
  async getPedigreeTree(petId, maxDepth = 3, transaction) {
    const tree = { petId, depth: 0, parents: [] };
    const visited = new Set([petId]);
    await this._buildTree(tree, 1, maxDepth, transaction, visited);
    return tree;
  }

  async _buildTree(node, currentDepth, maxDepth, transaction, visited) {
    if (currentDepth > maxDepth) return;

    const pet = await Pet.findByPk(node.petId, {
      attributes: ['id', 'name', 'gender', 'speciesId', 'level', 'originEggId'],
      transaction,
    });
    if (!pet) return;
    node.name = pet.name;
    node.gender = pet.gender;
    node.level = pet.level;

    if (!pet.originEggId) return;
    const egg = await PetEgg.findByPk(pet.originEggId, {
      attributes: ['parentIdA', 'parentIdB', 'generation'],
      transaction,
    });
    if (!egg) return;
    node.generation = egg.generation;

    for (const parentId of [egg.parentIdA, egg.parentIdB]) {
      if (visited.has(parentId)) continue;
      visited.add(parentId);
      const child = { petId: parentId, depth: currentDepth, parents: [] };
      node.parents.push(child);
      await this._buildTree(child, currentDepth + 1, maxDepth, transaction, visited);
    }
  }
}

module.exports = new PedigreeService();
