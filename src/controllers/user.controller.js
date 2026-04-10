const { success, error } = require('../utils/response');
const userService = require('../services/user.service');

async function getProfile(req, res) {
  try {
    const result = await userService.getProfile(req.user.id);
    return success(res, result);
  } catch (err) {
    return error(res, 5001, err.message);
  }
}

async function updateProfile(req, res) {
  try {
    const result = await userService.updateProfile(req.user.id, req.body);
    return success(res, result, '更新成功');
  } catch (err) {
    return error(res, 5002, err.message);
  }
}

async function updatePassword(req, res) {
  try {
    const { oldPassword, newPassword } = req.body;
    const result = await userService.updatePassword(req.user.id, oldPassword, newPassword);
    return success(res, result, '密码更新成功');
  } catch (err) {
    return error(res, 5003, err.message);
  }
}

async function deleteAccount(req, res) {
  try {
    const result = await userService.deleteAccount(req.user.id);
    return success(res, result, result.message);
  } catch (err) {
    return error(res, 5004, err.message);
  }
}

async function getAddresses(req, res) {
  try {
    const result = await userService.getAddresses(req.user.id);
    return success(res, result);
  } catch (err) {
    return error(res, 5005, err.message);
  }
}

async function createAddress(req, res) {
  try {
    const result = await userService.createAddress(req.user.id, req.body);
    return success(res, result, '地址创建成功', 201);
  } catch (err) {
    return error(res, 5006, err.message);
  }
}

async function updateAddress(req, res) {
  try {
    const { addressId } = req.params;
    const result = await userService.updateAddress(req.user.id, addressId, req.body);
    return success(res, result, '更新成功');
  } catch (err) {
    return error(res, 5007, err.message);
  }
}

async function deleteAddress(req, res) {
  try {
    const { addressId } = req.params;
    const result = await userService.deleteAddress(req.user.id, addressId);
    return success(res, result, result.message);
  } catch (err) {
    return error(res, 5008, err.message);
  }
}

async function setDefaultAddress(req, res) {
  try {
    const { addressId } = req.params;
    const result = await userService.setDefaultAddress(req.user.id, addressId);
    return success(res, result, '设置成功');
  } catch (err) {
    return error(res, 5009, err.message);
  }
}

async function getFavorites(req, res) {
  try {
    const result = await userService.getFavorites(req.user.id);
    return success(res, result);
  } catch (err) {
    return error(res, 5010, err.message);
  }
}

async function addFavorite(req, res) {
  try {
    const { productId } = req.body;
    const result = await userService.addFavorite(req.user.id, productId);
    return success(res, result, '收藏成功', 201);
  } catch (err) {
    return error(res, 5011, err.message);
  }
}

async function removeFavorite(req, res) {
  try {
    const { productId } = req.params;
    const result = await userService.removeFavorite(req.user.id, productId);
    return success(res, result, result.message);
  } catch (err) {
    return error(res, 5012, err.message);
  }
}

async function getHistory(req, res) {
  try {
    const result = await userService.getHistory(req.user.id);
    return success(res, result);
  } catch (err) {
    return error(res, 5013, err.message);
  }
}

async function clearHistory(req, res) {
  try {
    const result = await userService.clearHistory(req.user.id);
    return success(res, { count: result }, '历史记录已清空');
  } catch (err) {
    return error(res, 5014, err.message);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  updatePassword,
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
  clearHistory,
};
