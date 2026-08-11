const marriageService = require('../services/marriage.service');
const { success, error } = require('../../../utils/response');

exports.propose = async (req, res) => {
  try {
    const { proposerPetId, targetPetId, ringId } = req.body;
    const result = await marriageService.propose(req.user.id, proposerPetId, targetPetId, ringId);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.accept = async (req, res) => {
  try {
    const result = await marriageService.accept(req.user.id, req.params.id);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.decline = async (req, res) => {
  try {
    const result = await marriageService.decline(req.user.id, req.params.id);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.divorce = async (req, res) => {
  try {
    const result = await marriageService.divorce(req.user.id, req.params.id);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.interact = async (req, res) => {
  try {
    const { action } = req.body;
    const result = await marriageService.interact(req.user.id, req.params.id, action);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.incubate = async (req, res) => {
  try {
    const result = await marriageService.incubateEgg(req.user.id, req.params.id);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.hatch = async (req, res) => {
  try {
    const result = await marriageService.hatch(req.user.id, req.params.eggId);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.myMarriage = async (req, res) => {
  try {
    const { petId } = req.query;
    const result = await marriageService.getMyMarriage(petId);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.myEggs = async (req, res) => {
  try {
    const result = await marriageService.getMyEggs(req.user.id);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};
