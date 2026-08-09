const { success, error } = require('../../../utils/response');
const taskService = require('../services/task.service');

async function getTasks(req, res) {
  try {
    const list = await taskService.getTaskList();
    return success(res, list);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function getTask(req, res) {
  try {
    const task = await taskService.getTaskDetail(req.params.id);
    if (!task) return error(res, 7108, '任务不存在', 404);
    return success(res, task);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function assign(req, res) {
  try {
    const { taskId } = req.body;
    const result = await taskService.assignTask(req.user.id, req.params.id, taskId);
    return success(res, result, '任务已派遣', 201);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function getAssignments(req, res) {
  try {
    const list = await taskService.getMyAssignments(req.user.id, req.params.id);
    return success(res, list);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function claim(req, res) {
  try {
    const result = await taskService.claimReward(req.user.id, req.params.id);
    return success(res, result, '奖励已领取');
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function cancel(req, res) {
  try {
    const result = await taskService.cancelAssignment(req.user.id, req.params.id);
    return success(res, result, '已取消任务');
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

module.exports = { getTasks, getTask, assign, getAssignments, claim, cancel };
