const { success, error } = require('../../../utils/response');
const petService = require('../services/pet.service');

async function getSpecies(req, res) {
  try {
    const list = await petService.getSpeciesList();
    return success(res, list);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function getSpeciesDetail(req, res) {
  try {
    const sp = await petService.getSpeciesDetail(req.params.id);
    if (!sp) return error(res, 7101, '物种不存在', 404);
    return success(res, sp);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function getMyPets(req, res) {
  try {
    const pets = await petService.getMyPets(req.user.id);
    // 注入实时属性
    const result = pets.map((p) => {
      const data = p.toJSON();
      const realtime = petService.getRealtimeStats(p);
      data.realtimeStats = realtime;
      return data;
    });
    return success(res, result);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function getPet(req, res) {
  try {
    const pet = await petService.getPetDetail(req.user.id, req.params.id);
    if (!pet) return error(res, 7107, '宠物不存在或不属于您', 404);
    const data = pet.toJSON();
    data.realtimeStats = petService.getRealtimeStats(pet);
    return success(res, data);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function adopt(req, res) {
  try {
    const pet = await petService.adoptPet(req.user.id, req.body);
    return success(res, pet, '领养成功', 201);
  } catch (err) {
    const code = err.code || 5001;
    const status = code === 5001 ? 500 : 400;
    return error(res, code, err.message, status);
  }
}

async function updateAppearance(req, res) {
  try {
    const { appearance, accessoryProductId } = req.body;
    const pet = await petService.updateAppearance(req.user.id, req.params.id, appearance, accessoryProductId);
    return success(res, pet, '形象已更新');
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function deletePet(req, res) {
  try {
    const ok = await petService.deletePet(req.user.id, req.params.id);
    if (!ok) return error(res, 7107, '宠物不存在或不属于您', 404);
    return success(res, null, '已放弃宠物');
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

module.exports = { getSpecies, getSpeciesDetail, getMyPets, getPet, adopt, updateAppearance, deletePet };
