const morgan = require('morgan');
const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// M10: 按天 rotation 的 access log 流
function getAccessLogStream() {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  return fs.createWriteStream(path.join(logsDir, `access-${today}.log`), {
    flags: 'a',
  });
}

// 简易 rotation：每天首次写入时切换文件
let currentStream = getAccessLogStream();
let currentDate = new Date().toISOString().slice(0, 10);

const rotatingStream = {
  write(chunk, encoding, callback) {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== currentDate) {
      currentStream.end();
      // 清理 14 天前的日志
      cleanupOldLogs();
      currentStream = getAccessLogStream();
      currentDate = today;
    }
    currentStream.write(chunk, encoding, callback);
  },
};

function cleanupOldLogs() {
  try {
    const files = fs.readdirSync(logsDir);
    const now = Date.now();
    const fourteenDaysAgo = now - 14 * 24 * 60 * 60 * 1000;
    files.forEach((file) => {
      if (file.startsWith('access-') && file.endsWith('.log')) {
        const filePath = path.join(logsDir, file);
        const stat = fs.statSync(filePath);
        if (stat.mtime.getTime() < fourteenDaysAgo) {
          fs.unlinkSync(filePath);
        }
      }
    });
  } catch (e) {
    // ignore cleanup errors
  }
}

const logger = morgan('combined', { stream: rotatingStream });

function logInfo(message) {
  console.log(`[INFO] ${new Date().toISOString()} - ${message}`);
}

function logError(message) {
  console.error(`[ERROR] ${new Date().toISOString()} - ${message}`);
}

module.exports = {
  logger,
  logInfo,
  logError,
};
