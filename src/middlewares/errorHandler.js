const { Sequelize } = require('sequelize');
const { error } = require('../utils/response');
const { logError } = require('../utils/logger');

function errorHandler() {
  return (err, req, res, next) => {
    logError(`${err.name}: ${err.message}`);

    if (err instanceof Sequelize.ValidationError) {
      const messages = err.errors.map((e) => e.message).join('; ');
      return error(res, 5002, messages, 400);
    }

    if (err instanceof Sequelize.UniqueConstraintError) {
      const messages = err.errors.map((e) => e.message).join('; ');
      return error(res, 5002, messages, 400);
    }

    return error(res, 5001, '服务器内部错误', 500);
  };
}

module.exports = errorHandler;
