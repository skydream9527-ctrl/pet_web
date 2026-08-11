const { success, error } = require('../../../utils/response');
const cosmeticService = require('../services/cosmetic.service');

async function list(req, res) {
  try {
    const cosmetics = await cosmeticService.getCosmeticList(req.query);
    return success(res, cosmetics);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function detail(req, res) {
  try {
    const cosmetic = await cosmeticService.getCosmeticDetail(req.params.id);
    if (!cosmetic) return error(res, 7301, '装扮不存在', 404);
    return success(res, cosmetic);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function purchase(req, res) {
  try {
    const { petId, cosmeticId } = req.body;
    const result = await cosmeticService.purchase(req.user.id, petId, cosmeticId);
    return success(res, result, '购买成功', 201);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function equip(req, res) {
  try {
    const { petId } = req.body;
    const result = await cosmeticService.equip(req.user.id, petId, req.params.id);
    return success(res, result, '装备成功');
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function unequip(req, res) {
  try {
    const result = await cosmeticService.unequip(req.user.id, req.params.id);
    return success(res, result, '卸下成功');
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function my(req, res) {
  try {
    const { petId, onlyEquipped } = req.query;
    const list = await cosmeticService.getMyCosmetics(petId, onlyEquipped === 'true');
    return success(res, list);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

// 套装库列表
async function getSetList(req, res) {
  try {
    const sets = await cosmeticService.getSetList(req.query);
    return success(res, sets);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

// 套装详情
async function getSetDetail(req, res) {
  try {
    const set = await cosmeticService.getSetDetail(req.params.id);
    if (!set) return error(res, 7305, '套装不存在', 404);
    return success(res, set);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

// 我的已激活套装
async function getMyActivatedSets(req, res) {
  try {
    const { petId } = req.query;
    const sets = await cosmeticService.getMyActivatedSets(parseInt(petId));
    return success(res, sets);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

// 试穿预览
async function preview(req, res) {
  try {
    const { petId, cosmeticIds } = req.body;
    const result = await cosmeticService.preview(petId, cosmeticIds || []);
    return success(res, result);
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

module.exports = { list, detail, purchase, equip, unequip, my, getSetList, getSetDetail, getMyActivatedSets, preview };
