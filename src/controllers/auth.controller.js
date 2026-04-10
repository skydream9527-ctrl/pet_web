const { success, error } = require('../utils/response');
const authService = require('../services/auth.service');

async function register(req, res) {
  try {
    const { email, password, nickname } = req.body;
    const result = await authService.register(email, password, nickname);
    return success(res, result, '注册成功', 201);
  } catch (err) {
    return error(res, 4001, err.message, 400);
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    const ip = req.ip || req.connection.remoteAddress;
    const result = await authService.login(email, password, ip);
    return success(res, result, '登录成功');
  } catch (err) {
    return error(res, 4002, err.message, 401);
  }
}

async function logout(req, res) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    await authService.logout(req.user.id, token);
    return success(res, null, '退出成功');
  } catch (err) {
    return error(res, 4003, err.message);
  }
}

async function refresh(req, res) {
  try {
    const { refreshToken } = req.body;
    const result = await authService.refreshToken(req.user.id, refreshToken);
    return success(res, result, '刷新成功');
  } catch (err) {
    return error(res, 4004, err.message, 401);
  }
}

async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    const result = await authService.forgotPassword(email);
    return success(res, result, result.message);
  } catch (err) {
    return error(res, 4005, err.message);
  }
}

async function resetPassword(req, res) {
  try {
    const { token, password } = req.body;
    const result = await authService.resetPassword(token, password);
    return success(res, result, result.message);
  } catch (err) {
    return error(res, 4006, err.message, 400);
  }
}

async function getMe(req, res) {
  try {
    const result = await authService.getMe(req.user.id);
    return success(res, result);
  } catch (err) {
    return error(res, 4007, err.message);
  }
}

module.exports = {
  register,
  login,
  logout,
  refresh,
  forgotPassword,
  resetPassword,
  getMe,
};
