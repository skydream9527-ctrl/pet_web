const { logInfo, logError } = require('../../../utils/logger');
const decayService = require('./decay.service');
const taskService = require('./task.service');

// 调度间隔
const TASK_SETTLE_INTERVAL_MS = 60 * 1000;       // 1 分钟
const DECAY_INTERVAL_MS = 10 * 60 * 1000;          // 10 分钟
const MOOD_PENALTY_INTERVAL_MS = 30 * 60 * 1000;   // 30 分钟
const JOB_CHECK_INTERVAL_MS = 2 * 60 * 1000;       // 2 分钟

let taskSettleTimer = null;
let decayTimer = null;
let moodPenaltyTimer = null;
let jobCheckTimer = null;
let isRunning = false;

// 单次任务结算（包装 taskService.checkCompletedTasks 容错）
async function runTaskSettle() {
  try {
    const count = await taskService.checkCompletedTasks();
    if (count > 0) {
      logInfo(`Task settle: ${count} tasks completed`);
    }
  } catch (err) {
    logError(`Task settle failed: ${err.message}`);
  }
}

// 单次衰减
async function runDecay() {
  try {
    await decayService.runDecayCycle();
  } catch (err) {
    logError(`Decay cycle failed: ${err.message}`);
  }
}

// 单次心情惩罚
async function runMoodPenalty() {
  try {
    await decayService.runMoodPenalty();
  } catch (err) {
    logError(`Mood penalty failed: ${err.message}`);
  }
}

// 打工完成检查
async function runJobCheck() {
  try {
    const jobService = require('./job.service');
    const count = await jobService.checkCompletedJobs();
    if (count > 0) {
      logInfo(`Job check: ${count} jobs completed`);
    }
  } catch (err) {
    logError(`Job check failed: ${err.message}`);
  }
}

/**
 * 启动所有定时任务
 */
function start() {
  if (isRunning) {
    logInfo('Scheduler already running');
    return;
  }
  isRunning = true;

  // 任务结算：每 1 分钟
  taskSettleTimer = setInterval(runTaskSettle, TASK_SETTLE_INTERVAL_MS);
  logInfo('Scheduler started: task settle (1min interval)');

  // 属性衰减：每 10 分钟
  decayTimer = setInterval(runDecay, DECAY_INTERVAL_MS);
  logInfo('Scheduler started: decay cycle (10min interval)');

  // 心情惩罚：每 30 分钟
  moodPenaltyTimer = setInterval(runMoodPenalty, MOOD_PENALTY_INTERVAL_MS);
  logInfo('Scheduler started: mood penalty (30min interval)');

  // 打工完成检查：每 2 分钟
  jobCheckTimer = setInterval(runJobCheck, JOB_CHECK_INTERVAL_MS);
  logInfo('Scheduler started: job check (2min interval)');

  // 启动后立即执行一次任务结算，避免重启后遗漏
  runTaskSettle();
}

/**
 * 停止所有定时任务
 */
function stop() {
  if (taskSettleTimer) {
    clearInterval(taskSettleTimer);
    taskSettleTimer = null;
  }
  if (decayTimer) {
    clearInterval(decayTimer);
    decayTimer = null;
  }
  if (moodPenaltyTimer) {
    clearInterval(moodPenaltyTimer);
    moodPenaltyTimer = null;
  }
  if (jobCheckTimer) {
    clearInterval(jobCheckTimer);
    jobCheckTimer = null;
  }
  isRunning = false;
  logInfo('Scheduler stopped');
}

function getStatus() {
  return {
    isRunning,
    intervals: {
      taskSettle: TASK_SETTLE_INTERVAL_MS,
      decay: DECAY_INTERVAL_MS,
      moodPenalty: MOOD_PENALTY_INTERVAL_MS,
      jobCheck: JOB_CHECK_INTERVAL_MS,
    },
  };
}

module.exports = { start, stop, getStatus };
