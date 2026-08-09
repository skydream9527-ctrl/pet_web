const config = require('../config');

function success(res, data = null, message = 'success', statusCode = 200) {
  return res.status(statusCode).json({
    code: 0,
    message,
    data,
  });
}

function error(res, code, message, statusCode = 400) {
  // 生产环境屏蔽业务层透传的 err.message，仅展示通用提示
  // 业务方主动传入的 code != 5001 时视为业务错误，保留 message
  // 5001 = 服务器内部错误，prod 下用通用消息替代 err.message
  let safeMessage = message;
  if (config.isProduction && code === 5001) {
    safeMessage = '服务器内部错误';
  }
  return res.status(statusCode).json({
    code,
    message: safeMessage,
    data: null,
  });
}

function paginated(res, list, pagination, message = 'success') {
  return res.status(200).json({
    code: 0,
    message,
    data: {
      list,
      pagination,
    },
  });
}

module.exports = {
  success,
  error,
  paginated,
};
