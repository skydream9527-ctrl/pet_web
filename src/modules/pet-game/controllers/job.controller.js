const { success, error } = require('../../../utils/response');
const jobService = require('../services/job.service');

async function list(req, res) {
  try {
    const jobs = await jobService.getJobList(req.query);
    return success(res, jobs);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function detail(req, res) {
  try {
    const job = await jobService.getJobDetail(req.params.id);
    if (!job) return error(res, 7208, '职业不存在', 404);
    return success(res, job);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function start(req, res) {
  try {
    const { petId, jobId } = req.body;
    const result = await jobService.startWork(req.user.id, petId, jobId);
    return success(res, result, '开始打工', 201);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function myRecords(req, res) {
  try {
    const { petId } = req.query;
    const list = await jobService.getMyJobRecords(petId);
    return success(res, list);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function claim(req, res) {
  try {
    const result = await jobService.claimReward(req.user.id, req.params.id);
    return success(res, result, '工资已领取');
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function cancel(req, res) {
  try {
    const result = await jobService.cancelWork(req.user.id, req.params.id);
    return success(res, result, '已取消工作');
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

module.exports = { list, detail, start, myRecords, claim, cancel };
