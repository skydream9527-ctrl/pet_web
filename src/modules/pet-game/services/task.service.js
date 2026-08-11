const { Pet, Task, TaskAssignment } = require('../models');
const { sequelize } = require('../../../config/database');
const { Op } = require('sequelize');
const levelService = require('./level.service');

async function getTaskList() {
  return Task.findAll({
    where: { status: 1 },
    order: [['requiredLevel', 'ASC'], ['coinReward', 'ASC']],
  });
}

async function getTaskDetail(id) {
  return Task.findByPk(id);
}

async function assignTask(userId, petId, taskId) {
  const transaction = await sequelize.transaction();
  try {
    // 锁定 pet 行
    const pet = await Pet.findOne({
      where: { id: petId, userId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!pet) {
      throw { code: 7107, message: '宠物不存在或不属于您' };
    }
    if (pet.status === 'busy') {
      throw { code: 7106, message: '宠物忙碌中，无法派遣任务' };
    }

    const task = await Task.findByPk(taskId, { transaction });
    if (!task) {
      throw { code: 7108, message: '任务不存在' };
    }
    if (task.status !== 1) {
      throw { code: 7108, message: '任务不可用' };
    }

    // 校验等级
    if (pet.level < task.requiredLevel) {
      throw { code: 7105, message: '等级不足' };
    }
    // 校验饱食度
    if (pet.satiety < task.minSatiety) {
      throw { code: 7103, message: '饱食度过低' };
    }
    // 校验体力
    if (pet.stamina < task.staminaCost) {
      throw { code: 7104, message: '体力不足' };
    }

    // 扣体力 + 改状态（原子操作）
    await pet.update(
      {
        stamina: pet.stamina - task.staminaCost,
        status: 'busy',
        lastTaskAt: new Date(),
      },
      { transaction }
    );

    // 创建派遣记录
    const assignment = await TaskAssignment.create(
      {
        petId,
        taskId,
        startedAt: new Date(),
        completesAt: new Date(Date.now() + task.duration * 1000),
        status: 'in_progress',
        taskSnapshot: {
          name: task.name,
          description: task.description,
          coinReward: task.coinReward,
          expReward: task.expReward,
          duration: task.duration,
        },
        rewardClaimed: false,
      },
      { transaction }
    );

    await transaction.commit();
    return { assignment, pet };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

async function getMyAssignments(userId, petId) {
  const pet = await Pet.findOne({ where: { id: petId, userId } });
  if (!pet) {
    const err = new Error('宠物不存在或不属于您');
    err.code = 7107;
    throw err;
  }
  return TaskAssignment.findAll({
    where: { petId },
    include: [{ model: Task }],
    order: [['createdAt', 'DESC']],
    limit: 50,
  });
}

// 检查并标记完成的任务（定时任务调用，也可在领取时检查）
async function checkCompletedTasks() {
  const now = new Date();
  const assignments = await TaskAssignment.findAll({
    where: {
      status: 'in_progress',
      completesAt: { [Op.lte]: now },
    },
    include: [{ model: Pet, as: 'Pet' }],
  });

  for (const a of assignments) {
    const transaction = await sequelize.transaction();
    try {
      await a.update({ status: 'completed' }, { transaction });
      // 恢复宠物为 idle
      if (a.Pet) {
        await a.Pet.update({ status: 'idle' }, { transaction });
      }
      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      // 记录错误继续处理下一条
    }
  }
  return assignments.length;
}

async function claimReward(userId, assignmentId) {
  const transaction = await sequelize.transaction();
  try {
    const assignment = await TaskAssignment.findByPk(assignmentId, {
      include: [{ model: Pet, as: 'Pet' }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!assignment) {
      throw { code: 7201, message: '任务指派不存在' };
    }
    if (assignment.Pet.userId !== userId) {
      throw { code: 7107, message: '宠物不存在或不属于您' };
    }

    const now = new Date();
    const canClaim = (assignment.status === 'in_progress' && assignment.completesAt <= now)
      || (assignment.status === 'completed' && !assignment.rewardClaimed);

    if (!canClaim) {
      if (assignment.rewardClaimed) {
        throw { code: 7110, message: '奖励已领取' };
      }
      throw { code: 7109, message: '任务尚未完成' };
    }

    const snapshot = assignment.taskSnapshot || {};
    const coinReward = snapshot.coinReward || 0;
    const expReward = snapshot.expReward || 0;

    // 原子增加金币
    await assignment.Pet.increment('coins', { by: coinReward, transaction });

    // 增加经验（需要在事务内）
    let levelResult = null;
    if (expReward > 0) {
      levelResult = await levelService.addExp(assignment.Pet, expReward, transaction);
    }

    // 标记奖励已领取
    await assignment.update(
      { rewardClaimed: true, status: 'completed' },
      { transaction }
    );

    // 恢复宠物状态为 idle
    await assignment.Pet.update({ status: 'idle' }, { transaction });

    await transaction.commit();
    return {
      pet: assignment.Pet,
      assignment,
      coinReward,
      expReward,
      levelResult,
    };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

async function cancelAssignment(userId, assignmentId) {
  const assignment = await TaskAssignment.findByPk(assignmentId, {
    include: [{ model: Pet, as: 'Pet' }],
  });
  if (!assignment) {
    throw { code: 7201, message: '任务指派不存在' };
  }
  if (assignment.Pet.userId !== userId) {
    throw { code: 7107, message: '宠物不存在或不属于您' };
  }
  // 仅 in_progress 可取消
  if (assignment.status !== 'in_progress') {
    throw { code: 1001, message: '只能取消进行中的任务' };
  }

  const transaction = await sequelize.transaction();
  try {
    await assignment.update({ status: 'cancelled' }, { transaction });
    await assignment.Pet.update({ status: 'idle' }, { transaction });
    await transaction.commit();
    return { success: true };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

module.exports = {
  getTaskList,
  getTaskDetail,
  assignTask,
  getMyAssignments,
  checkCompletedTasks,
  claimReward,
  cancelAssignment,
};
