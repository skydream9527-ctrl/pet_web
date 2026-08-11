const { error } = require('../utils/response');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { value, error: validationError } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (validationError) {
      const messages = validationError.details.map((d) => d.message).join('; ');
      return error(res, 4000, messages, 400);
    }

    // 回写校验后的值（含默认值和类型转换）
    req[source] = value;
    next();
  };
}

module.exports = { validate };
