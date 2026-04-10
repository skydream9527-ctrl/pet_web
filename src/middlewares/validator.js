const { error } = require('../utils/response');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { error: validationError } = schema.validate(req[source], {
      abortEarly: false,
    });

    if (validationError) {
      const messages = validationError.details.map((d) => d.message).join('; ');
      return error(res, 4000, messages, 400);
    }

    next();
  };
}

module.exports = { validate };
