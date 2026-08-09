const { Pet, Task, TaskAssignment } = require('../models');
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
  // 1. 校验宠物
  const pet = await Pet.findOne({ where: { id: petId, userId } });
  if (!pet) {
    const err = new Error('宠物不存在或不属于您');
    err.code = 7107;
    throw err;
  }
  if (pet.status !== 'idle') {
    const err = new Error('宠物忙碌中');
    err.code = 7106;
    throw err;
  }

  // 2. 校验任务
  const task = await Task.findByPk(taskId);
  if (!task || task.status !== 1) {
    const err = new Error('任务不存在或已下架');
    err.code = 7108;
    throw err;
  }

  // 3. 校验等级
  if (pet.level < task.requiredLevel) {
    const err = new Error(`等级不足，需要 ${task.requiredLevel} 级`);
    err.code = 7105;
    throw err;
  }

  // 4. 校验饱食度
  if (pet.satiety < task.minSatiety) {
    const err = new Error(`饱食度过低，需要至少 ${task.minSatiety}`);
    err.code = 7103;
    throw err;
  }

  // 5. 校验体力
  if (pet.stamina < task.staminaCost) {
    const err = new Error('体力不足');
    err.code = 7104;
    throw err;
  }

  // 6. 扣体力、设置 busy
  const completesAt = new Date(Date.now() + task.duration * 1000);
  await pet.update({
    stamina: pet.stamina - task.staminaCost,
    status: 'busy',
    lastTaskAt: new Date(),
  });

  // 7. 创建派遣
  const assignment = await TaskAssignment.create({
    petId,
    taskId,
    status: 'in_progress',
    startedAt: new Date(),
    completesAt,
    taskSnapshot: {
      name: task.name,
      description: task.description,
      duration: task.duration,
      coinReward: task.coinReward,
      expReward: task.expReward,
    },
  });

  return { assignment, pet };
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
  const { Op } = require('sequelize');
  const assignments = await TaskAssignment.findAll({
    where: {
      status: 'in_progress',
      completesAt: { [Op.lte]: new Date() },
    },
  });
  for (const a of assignments) {
    await a.update({ status: 'completed' });
    // 不自动恢复 idle，需要用户领取奖励时才恢复
  }
  return assignments.length;
}

async function claimReward(userId, assignmentId) {
  // 1. 查找派遣记录
  const assignment = await TaskAssignment.findByPk(assignmentId, {
    include: [{ model: Pet }],
  });
  if (!assignment) {
    const err = new Error('任务指派不存在');
    err.code = 7201;
    throw err;
  }
  if (assignment.Pet.userId !== userId) {
    const err = new Error('宠物不存在或不属于您');
    err.code = 7107;
    throw err;
  }

  // 2. 校验状态
  if (assignment.status !== 'completed') {
    // 检查是否已完成
    if (assignment.completesAt > new Date()) {
      const err = new Error('任务尚未完成');
      err.code = 7109;
      throw err;
    }
    // 标记完成
    await assignment.update({ status: 'completed' });
  }
  if (assignment.rewardClaimed) {
    const err = new Error('奖励已领取');
    err.code = 7110;
    throw err;
  }

  // 3. 发放奖励
  const snapshot = assignment.taskSnapshot || {};
  const coinReward = snapshot.coinReward || 0;
  const expReward = snapshot.expReward || 0;

  const pet = assignment.Pet;
  const newCoins = pet.coins + coinReward;
  await pet.update({ coins: newCoins });

  // 4. 增加经验 + 升级
  let levelResult = null;
  if (expReward > 0) {
    levelResult = await levelService.addExp(pet, expReward);
  }

  // 5. 恢复 idle 状态
  await pet.update({ status: 'idle' });
  await assignment.update({ rewardClaimed: true });

  return { pet, assignment, coinReward, expReward, levelResult };
}

async function cancelAssignment(userId, assignmentId) {
  const assignment = await TaskAssignment.findByPk(assignmentId, {
    include: [{ model: Pet }],
  });
  if (!assignment) {
    const err = new Error('任务指派不存在');
    err.code = 7201;
    throw err;
  }
  if (assignment.Pet.userId !== userId) {
    const err = new Error('宠物不存在或不属于您');
    err.code = 7107;
    throw err;
  }
  if (assignment.status === 'completed' && assignment.rewardClaimed) {
    const err = new Error('奖励已领取，无法取消');
    err.code = 7110;
    throw err;
  }
  await assignment.update({ status: 'cancelled' });
  await assignment.Pet.update({ status: 'idle' });
  return assignment;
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
