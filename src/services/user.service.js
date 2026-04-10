const { User, Address, Favorite, History } = require('../models');
const { comparePassword, hashPassword } = require('../utils/bcrypt');
const { getClient } = require('../config/redis');

const REFRESH_TOKEN_KEY = (userId) => `refresh_token:${userId}`;

async function updateProfile(userId, data) {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new Error('用户不存在');
  }

  await user.update(data);

  const userData = user.toJSON();
  delete userData.password;
  return userData;
}

async function updatePassword(userId, oldPassword, newPassword) {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new Error('用户不存在');
  }

  const isValid = await comparePassword(oldPassword, user.password);
  if (!isValid) {
    throw new Error('原密码错误');
  }

  const hashed = await hashPassword(newPassword);
  await user.update({ password: hashed });

  const redisClient = getClient();
  await redisClient.del(REFRESH_TOKEN_KEY(userId));

  const userData = user.toJSON();
  delete userData.password;
  return userData;
}

async function getProfile(userId) {
  const user = await User.findByPk(userId, {
    attributes: { exclude: ['password'] },
  });

  if (!user) {
    throw new Error('用户不存在');
  }

  return user.toJSON();
}

async function deleteAccount(userId) {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new Error('用户不存在');
  }

  await user.update({ status: 0 });

  const redisClient = getClient();
  await redisClient.del(REFRESH_TOKEN_KEY(userId));

  return { message: '账号已注销' };
}

async function getAddresses(userId) {
  return Address.findAll({
    where: { userId },
    order: [['isDefault', 'DESC'], ['createdAt', 'DESC']],
  });
}

async function createAddress(userId, data) {
  const count = await Address.count({ where: { userId } });
  if (count >= 10) {
    throw new Error('最多只能添加10个地址');
  }

  if (data.isDefault) {
    await Address.update(
      { isDefault: false },
      { where: { userId } }
    );
  }

  return Address.create({ userId, ...data });
}

async function updateAddress(userId, addressId, data) {
  const address = await Address.findOne({
    where: { id: addressId, userId },
  });

  if (!address) {
    throw new Error('地址不存在');
  }

  await address.update(data);
  return address;
}

async function deleteAddress(userId, addressId) {
  const address = await Address.findOne({
    where: { id: addressId, userId },
  });

  if (!address) {
    throw new Error('地址不存在');
  }

  await address.destroy();
  return { message: '地址已删除' };
}

async function setDefaultAddress(userId, addressId) {
  const address = await Address.findOne({
    where: { id: addressId, userId },
  });

  if (!address) {
    throw new Error('地址不存在');
  }

  await Address.update(
    { isDefault: false },
    { where: { userId } }
  );

  await address.update({ isDefault: true });
  return address;
}

async function getFavorites(userId) {
  return Favorite.findAll({
    where: { userId },
    order: [['createdAt', 'DESC']],
  });
}

async function addFavorite(userId, productId) {
  const [favorite, isNew] = await Favorite.findOrCreate({
    where: { userId, productId },
    defaults: { userId, productId },
  });

  return { favorite, isNew };
}

async function removeFavorite(userId, productId) {
  const result = await Favorite.destroy({
    where: { userId, productId },
  });

  if (!result) {
    throw new Error('收藏不存在');
  }

  return { message: '已取消收藏' };
}

async function getHistory(userId) {
  return History.findAll({
    where: { userId },
    order: [['viewedAt', 'DESC']],
    limit: 50,
  });
}

async function addHistory(userId, productId) {
  await History.destroy({
    where: { userId, productId },
  });

  return History.create({ userId, productId });
}

async function clearHistory(userId) {
  return History.destroy({
    where: { userId },
  });
}

module.exports = {
  updateProfile,
  updatePassword,
  getProfile,
  deleteAccount,
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  getFavorites,
  addFavorite,
  removeFavorite,
  getHistory,
  addHistory,
  clearHistory,
};
