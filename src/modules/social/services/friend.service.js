const { Friendship, PetVisit } = require('../models');
const { Pet, User } = require('../../../models');
const { sequelize } = require('../../../config/database');
const { Op } = require('sequelize');

class FriendService {
  // 获取好友列表
  async getFriendList(userId, status = 'active') {
    return Friendship.findAll({
      where: {
        [Op.or]: [{ userAId: userId }, { userBId: userId }],
        status,
      },
      include: [
        { model: User, as: 'requester' },
        { model: User, as: 'target' },
      ],
      order: [['lastInteractionAt', 'DESC']],
    });
  }

  // 发送好友请求
  async sendRequest(userAId, userBId) {
    if (userAId === userBId) {
      throw { code: 7401, message: '不能添加自己为好友' };
    }

    // 检查是否已有好友关系
    const existing = await Friendship.findOne({
      where: {
        [Op.or]: [
          { userAId, userBId },
          { userAId: userBId, userBId: userAId },
        ],
      },
    });
    if (existing) {
      if (existing.status === 'active') throw { code: 7402, message: '已经是好友' };
      if (existing.status === 'pending') throw { code: 7403, message: '已有待处理请求' };
      if (existing.status === 'blocked') throw { code: 7404, message: '已被拉黑' };
    }

    return Friendship.create({
      userAId,
      userBId,
      status: 'pending',
      intimacy: 0,
      lastInteractionAt: new Date(),
    });
  }

  // 接受好友请求
  async acceptRequest(userId, friendshipId) {
    const friendship = await Friendship.findByPk(friendshipId);
    if (!friendship) throw { code: 7405, message: '好友请求不存在' };
    if (friendship.userBId !== userId) {
      throw { code: 7406, message: '无权处理此请求' };
    }
    if (friendship.status !== 'pending') {
      throw { code: 7407, message: '请求已被处理' };
    }
    await friendship.update({ status: 'active', lastInteractionAt: new Date() });
    return { friendship };
  }

  // 拒绝/删除好友
  async declineRequest(userId, friendshipId) {
    const friendship = await Friendship.findByPk(friendshipId);
    if (!friendship) throw { code: 7405, message: '好友请求不存在' };
    if (friendship.userAId !== userId && friendship.userBId !== userId) {
      throw { code: 7406, message: '无权处理此请求' };
    }
    await friendship.update({ status: 'declined' });
    return { success: true };
  }

  // 拉黑好友
  async blockFriend(userId, friendshipId) {
    const friendship = await Friendship.findByPk(friendshipId);
    if (!friendship) throw { code: 7405, message: '好友关系不存在' };
    if (friendship.userAId !== userId && friendship.userBId !== userId) {
      throw { code: 7406, message: '无权处理' };
    }
    await friendship.update({ status: 'blocked' });
    return { success: true };
  }

  // 串门（访问好友宠物）
  async visit(userId, visitorPetId, hostPetId) {
    const transaction = await sequelize.transaction();
    try {
      // 校验访客宠物
      const visitorPet = await Pet.findOne({
        where: { id: visitorPetId, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!visitorPet) throw { code: 7107, message: '访客宠物不存在' };

      // 校验主人宠物
      const hostPet = await Pet.findByPk(hostPetId, {
        include: [{ model: User, as: 'User' }],
        transaction,
      });
      if (!hostPet) throw { code: 7108, message: '目标宠物不存在' };

      // 校验好友关系
      const friendship = await Friendship.findOne({
        where: {
          [Op.or]: [
            { userAId: userId, userBId: hostPet.userId },
            { userAId: hostPet.userId, userBId: userId },
          ],
          status: 'active',
        },
        transaction,
      });
      if (!friendship) throw { code: 7408, message: '不是好友，无法串门' };

      // 记录访问
      const visit = await PetVisit.create({
        visitorPetId,
        hostPetId,
        action: 'visit',
        visitedAt: new Date(),
      }, { transaction });

      // 增加亲密度
      const newIntimacy = Math.min(100, friendship.intimacy + 1);
      await friendship.update({
        intimacy: newIntimacy,
        lastInteractionAt: new Date(),
      }, { transaction });

      await transaction.commit();
      return { visit, intimacy: newIntimacy };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  // 投喂好友宠物
  async feed(userId, visitorPetId, hostPetId, productId) {
    const transaction = await sequelize.transaction();
    try {
      const visitorPet = await Pet.findOne({
        where: { id: visitorPetId, userId },
        transaction,
      });
      if (!visitorPet) throw { code: 7107, message: '访客宠物不存在' };

      const hostPet = await Pet.findByPk(hostPetId, { transaction });
      if (!hostPet) throw { code: 7108, message: '目标宠物不存在' };

      // 校验好友关系
      const friendship = await Friendship.findOne({
        where: {
          [Op.or]: [
            { userAId: userId, userBId: hostPet.userId },
            { userAId: hostPet.userId, userBId: userId },
          ],
          status: 'active',
        },
        transaction,
      });
      if (!friendship) throw { code: 7408, message: '不是好友' };

      // 扣库存
      const inventoryService = require('../../shop/services/inventory.service');
      const consumed = await inventoryService.consumeStock(userId, productId, 1, transaction);
      if (!consumed) throw { code: 7002, message: '库存不足' };

      // 给好友宠物加饱食度
      const newSatiety = Math.min(100, hostPet.satiety + 10);
      await hostPet.update({ satiety: newSatiety }, { transaction });

      // 记录互动
      const visit = await PetVisit.create({
        visitorPetId,
        hostPetId,
        action: 'feed',
        reward: { satietyGain: 10 },
        visitedAt: new Date(),
      }, { transaction });

      // 增加亲密度
      const newIntimacy = Math.min(100, friendship.intimacy + 2);
      await friendship.update({
        intimacy: newIntimacy,
        lastInteractionAt: new Date(),
      }, { transaction });

      await transaction.commit();
      return { visit, intimacy: newIntimacy };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  // 合拍（记录互动，增加亲密度）
  async photo(userId, visitorPetId, hostPetId) {
    const transaction = await sequelize.transaction();
    try {
      const visitorPet = await Pet.findOne({
        where: { id: visitorPetId, userId },
        transaction,
      });
      if (!visitorPet) throw { code: 7107, message: '访客宠物不存在' };

      const hostPet = await Pet.findByPk(hostPetId, { transaction });
      if (!hostPet) throw { code: 7108, message: '目标宠物不存在' };

      const friendship = await Friendship.findOne({
        where: {
          [Op.or]: [
            { userAId: userId, userBId: hostPet.userId },
            { userAId: hostPet.userId, userBId: userId },
          ],
          status: 'active',
        },
        transaction,
      });
      if (!friendship) throw { code: 7408, message: '不是好友' };

      // 给双方增加心情
      await visitorPet.update(
        { mood: Math.min(100, visitorPet.mood + 5), lastPlayedAt: new Date() },
        { transaction }
      );
      await hostPet.update(
        { mood: Math.min(100, hostPet.mood + 5) },
        { transaction }
      );

      await PetVisit.create({
        visitorPetId,
        hostPetId,
        action: 'photo',
        reward: { moodGain: 5 },
        visitedAt: new Date(),
      }, { transaction });

      const newIntimacy = Math.min(100, friendship.intimacy + 3);
      await friendship.update({
        intimacy: newIntimacy,
        lastInteractionAt: new Date(),
      }, { transaction });

      await transaction.commit();
      return { intimacy: newIntimacy };
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }

  // 获取好友互动记录
  async getVisitHistory(petId, limit = 20) {
    return PetVisit.findAll({
      where: {
        [Op.or]: [{ visitorPetId: petId }, { hostPetId: petId }],
      },
      include: [
        { model: Pet, as: 'visitor' },
        { model: Pet, as: 'host' },
      ],
      order: [['visitedAt', 'DESC']],
      limit,
    });
  }

  // 雇佣好友宠物打工（亲密度 >= 50）
  async hireForJob(userId, myPetId, friendPetId, jobId) {
    const friendship = await Friendship.findOne({
      where: {
        [Op.or]: [
          { userAId: userId, userBId: (await Pet.findByPk(friendPetId)).userId },
          { userAId: (await Pet.findByPk(friendPetId)).userId, userBId: userId },
        ],
        status: 'active',
      },
    });
    if (!friendship) throw { code: 7408, message: '不是好友' };
    if (friendship.intimacy < 50) {
      throw { code: 7409, message: '亲密度不足，需达到 50' };
    }

    // 委托 job.service 启动打工（被雇佣的宠物 status 会变 busy）
    const jobService = require('../../pet-game/services/job.service');
    const friendPet = await Pet.findByPk(friendPetId);
    const result = await jobService.startWork(friendPet.userId, friendPetId, jobId);
    return result;
  }
}

module.exports = new FriendService();
