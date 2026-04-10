const Joi = require('joi');
const { validate } = require('../../src/middlewares/validator');
const { error } = require('../../src/utils/response');

jest.mock('../../src/utils/response', () => ({
  error: jest.fn((res, code, message, status) => {
    res.status(status).json({ code, message, data: null });
  }),
}));

describe('validator middleware', () => {
  let req, res, next;

  beforeEach(() => {
    jest.clearAllMocks();
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  it('calls next when validation passes', () => {
    const schema = Joi.object({
      email: Joi.string().email().required(),
    });
    req = { body: { email: 'test@example.com' } };
    const middleware = validate(schema);
    middleware(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  it('returns 400 with code 4000 when validation fails', () => {
    const schema = Joi.object({
      email: Joi.string().email().required(),
    });
    req = { body: { email: 'invalid' } };
    const middleware = validate(schema);
    middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 4000,
        data: null,
      })
    );
  });

  it('joins multiple error messages with semicolons', () => {
    const schema = Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().min(6).required(),
    });
    req = { body: { email: 'not-email', password: '123' } };
    const middleware = validate(schema);
    middleware(req, res, next);
    const response = res.json.mock.calls[0][0];
    expect(response.message).toContain(';');
  });

  it('validates from specified source', () => {
    const schema = Joi.object({
      id: Joi.number().integer().required(),
    });
    req = { params: { id: 1 }, body: { id: 'not-a-number' } };
    const middleware = validate(schema, 'params');
    middleware(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  it('validates query parameters', () => {
    const schema = Joi.object({
      page: Joi.number().integer().min(1),
    });
    req = { query: { page: 'abc' } };
    const middleware = validate(schema, 'query');
    middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
  });
});
