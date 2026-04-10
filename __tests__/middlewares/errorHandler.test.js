const { Sequelize } = require('sequelize');
const errorHandler = require('../../src/middlewares/errorHandler');
const { error } = require('../../src/utils/response');
const { logError } = require('../../src/utils/logger');

jest.mock('../../src/utils/response', () => ({
  error: jest.fn((res, code, message, status) => {
    res.status(status).json({ code, message, data: null });
  }),
}));
jest.mock('../../src/utils/logger');

describe('errorHandler middleware', () => {
  let req, res, next, middleware;

  beforeEach(() => {
    jest.clearAllMocks();
    req = {};
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
    middleware = errorHandler();
  });

  it('logs the error', () => {
    const err = new Error('Something went wrong');
    middleware(err, req, res, next);
    expect(logError).toHaveBeenCalled();
  });

  it('handles SequelizeValidationError', () => {
    const validationError = new Sequelize.ValidationError();
    validationError.errors = [
      { message: 'email must be a valid email' },
      { message: 'password is required' },
    ];

    middleware(validationError, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      code: 5002,
      message: 'email must be a valid email; password is required',
      data: null,
    });
  });

  it('handles SequelizeUniqueConstraintError', () => {
    const uniqueError = new Sequelize.UniqueConstraintError();
    uniqueError.errors = [{ message: 'email must be unique' }];

    middleware(uniqueError, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      code: 5002,
      message: 'email must be unique',
      data: null,
    });
  });

  it('handles unknown errors with default message', () => {
    const err = new Error('Unexpected error');

    middleware(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      code: 5001,
      message: '服务器内部错误',
      data: null,
    });
  });
});
