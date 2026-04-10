const crypto = require('crypto');
const { User, Role, UserRole, PasswordReset } = require('../models');
const { hashPassword, comparePassword } = require('../utils/bcrypt');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwt');
const { getClient } = require('../config/redis');
const { sendPasswordResetEmail } = require('./email.service');

const REFRESH_TOKEN_KEY = (userId) => `refresh_token:${userId}`;
const BLACKLIST_TOKEN_KEY = (token) => `blacklist:${token}`;

async function register(email, password, nickname) {
  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) {
    throw new Error('邮箱已被注册');
  }

  const hashed = await hashPassword(password);
  const user = await User.create({
    email,
    password: hashed,
    nickname,
  });

  const userRole = await Role.findOne({ where: { name: 'user' } });
  if (userRole) {
    await UserRole.create({ userId: user.id, roleId: userRole.id });
  }

  const payload = { userId: user.id, email: user.email };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  const redisClient = getClient();
  await redisClient.set(REFRESH_TOKEN_KEY(user.id), refreshToken, { EX: 7 * 24 * 60 * 60 });

  const userData = user.toJSON();
  delete userData.password;

  return { user: userData, accessToken, refreshToken };
}

async function login(email, password, ip) {
  const user = await User.findOne({
    where: { email },
    include: [{ model: Role, through: { attributes: [] } }],
  });

  if (!user) {
    throw new Error('邮箱或密码错误');
  }

  if (user.status !== 1) {
    throw new Error('账号已被禁用');
  }

  const isValid = await comparePassword(password, user.password);
  if (!isValid) {
    throw new Error('邮箱或密码错误');
  }

  await user.update({
    lastLoginAt: new Date(),
    lastLoginIp: ip,
  });

  const payload = { userId: user.id, email: user.email };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  const redisClient = getClient();
  await redisClient.set(REFRESH_TOKEN_KEY(user.id), refreshToken, { EX: 7 * 24 * 60 * 60 });

  const userData = user.toJSON();
  delete userData.password;

  const roles = user.Roles ? user.Roles.map((r) => r.name) : [];

  return { user: userData, accessToken, refreshToken, roles };
}

async function logout(userId, token) {
  const redisClient = getClient();
  await redisClient.del(REFRESH_TOKEN_KEY(userId));

  if (token) {
    await redisClient.set(BLACKLIST_TOKEN_KEY(token), '1', { EX: 2 * 60 * 60 });
  }
}

async function refreshToken(userId, oldRefreshToken) {
  const redisClient = getClient();
  const storedToken = await redisClient.get(REFRESH_TOKEN_KEY(userId));

  if (!storedToken || storedToken !== oldRefreshToken) {
    throw new Error('无效的刷新令牌');
  }

  const user = await User.findByPk(userId);
  if (!user) {
    throw new Error('用户不存在');
  }

  const payload = { userId: user.id, email: user.email };
  const newAccessToken = generateAccessToken(payload);
  const newRefreshToken = generateRefreshToken(payload);

  await redisClient.set(REFRESH_TOKEN_KEY(userId), newRefreshToken, { EX: 7 * 24 * 60 * 60 });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

async function forgotPassword(email) {
  const user = await User.findOne({ where: { email } });

  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await PasswordReset.create({
      userId: user.id,
      token,
      expiresAt,
    });

    await sendPasswordResetEmail(email, token);
  }

  return { message: '如果邮箱存在，重置链接已发送' };
}

async function resetPassword(token, newPassword) {
  const resetRecord = await PasswordReset.findOne({
    where: { token, used: false },
    include: [{ model: User }],
  });

  if (!resetRecord) {
    throw new Error('无效的重置令牌');
  }

  if (resetRecord.expiresAt < new Date()) {
    throw new Error('重置令牌已过期');
  }

  const hashed = await hashPassword(newPassword);
  await resetRecord.User.update({ password: hashed });

  await resetRecord.update({ used: true });

  const redisClient = getClient();
  await redisClient.del(REFRESH_TOKEN_KEY(resetRecord.userId));

  return { message: '密码重置成功' };
}

async function getMe(userId) {
  const user = await User.findOne({
    where: { id: userId },
    attributes: { exclude: ['password'] },
    include: [{ model: Role, through: { attributes: [] } }],
  });

  if (!user) {
    throw new Error('用户不存在');
  }

  const userData = user.toJSON();
  userData.roles = user.Roles ? user.Roles.map((r) => r.name) : [];

  return userData;
}

module.exports = {
  register,
  login,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  getMe,
};
