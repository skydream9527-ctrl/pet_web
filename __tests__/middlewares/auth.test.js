const authMiddleware = require('../../src/middlewares/auth');
const { verifyToken } = require('../../src/utils/jwt');
const { error } = require('../../src/utils/response');
const { logError } = require('../../src/utils/logger');
const { User, Role } = require('../../src/models');
const { getClient } = require('../../src/config/redis');

jest.mock('../../src/utils/jwt');
jest.mock('../../src/utils/logger');
jest.mock('../../src/models');
jest.mock('../../src/config/redis');
jest.mock('../../src/utils/response', () => ({
  error: jest.fn((res, code, message, status) => {
    res.status(status).json({ code, message, data: null });
  }),
}));

describe('authMiddleware', () => {
  let req, res, next, middleware;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
    middleware = authMiddleware();
    getClient.mockReturnValue(null);
  });

  it('returns 401 when no authorization header', async () => {
    await middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      code: 1005,
      message: '未提供认证令牌',
      data: null,
    });
  });

  it('returns 401 when authorization header does not start with Bearer', async () => {
    req.headers.authorization = 'Basic token123';
    await middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 401 when token is blacklisted', async () => {
    const mockClient = { get: jest.fn().mockResolvedValue('1') };
    getClient.mockReturnValue(mockClient);
    req.headers.authorization = 'Bearer validtoken';

    await middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      code: 1005,
      message: '认证令牌已失效',
      data: null,
    });
  });

  it('returns 401 when TokenExpiredError is thrown', async () => {
    const expiredErr = new Error('jwt expired');
    expiredErr.name = 'TokenExpiredError';
    verifyToken.mockImplementation(() => {
      throw expiredErr;
    });
    req.headers.authorization = 'Bearer expiredtoken';

    await middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      code: 1006,
      message: '认证令牌已过期',
      data: null,
    });
  });

  it('returns 401 when generic error is thrown', async () => {
    verifyToken.mockImplementation(() => {
      throw new Error('invalid signature');
    });
    req.headers.authorization = 'Bearer invalidtoken';

    await middleware(req, res, next);

    expect(logError).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      code: 1005,
      message: '无效的认证令牌',
      data: null,
    });
  });

  it('returns 401 when user not found', async () => {
    verifyToken.mockReturnValue({ userId: 1 });
    User.findByPk.mockResolvedValue(null);
    req.headers.authorization = 'Bearer validtoken';

    await middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      code: 1005,
      message: '用户不存在或已被禁用',
      data: null,
    });
  });

  it('returns 401 when user status is not 1', async () => {
    verifyToken.mockReturnValue({ userId: 1 });
    User.findByPk.mockResolvedValue({ status: 0, Roles: [] });
    req.headers.authorization = 'Bearer validtoken';

    await middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('sets req.user and calls next for valid token and active user', async () => {
    verifyToken.mockReturnValue({ userId: 1 });
    const mockUser = {
      id: 1,
      email: 'test@example.com',
      nickname: 'TestUser',
      avatar: 'avatar.png',
      status: 1,
      Roles: [{ name: 'user' }, { name: 'buyer' }],
    };
    User.findByPk.mockResolvedValue(mockUser);
    req.headers.authorization = 'Bearer validtoken';

    await middleware(req, res, next);

    expect(req.user).toEqual({
      id: 1,
      email: 'test@example.com',
      nickname: 'TestUser',
      avatar: 'avatar.png',
      roles: ['user', 'buyer'],
    });
    expect(next).toHaveBeenCalled();
  });
});
