function success(res, data = null, message = 'success', statusCode = 200) {
  return res.status(statusCode).json({
    code: 0,
    message,
    data,
  });
}

function error(res, code, message, statusCode = 400) {
  return res.status(statusCode).json({
    code,
    message,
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
