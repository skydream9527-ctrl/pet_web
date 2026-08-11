const friendService = require('../services/friend.service');
const { success, error } = require('../../../utils/response');

exports.list = async (req, res) => {
  try {
    const friends = await friendService.getFriendList(req.user.id, req.query.status || 'active');
    return success(res, friends);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.sendRequest = async (req, res) => {
  try {
    const { targetUserId } = req.body;
    const result = await friendService.sendRequest(req.user.id, targetUserId);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.accept = async (req, res) => {
  try {
    const result = await friendService.acceptRequest(req.user.id, req.params.id);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.decline = async (req, res) => {
  try {
    const result = await friendService.declineRequest(req.user.id, req.params.id);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.block = async (req, res) => {
  try {
    const result = await friendService.blockFriend(req.user.id, req.params.id);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.visit = async (req, res) => {
  try {
    const { visitorPetId, hostPetId } = req.body;
    const result = await friendService.visit(req.user.id, visitorPetId, hostPetId);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.feed = async (req, res) => {
  try {
    const { visitorPetId, hostPetId, productId } = req.body;
    const result = await friendService.feed(req.user.id, visitorPetId, hostPetId, productId);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.photo = async (req, res) => {
  try {
    const { visitorPetId, hostPetId } = req.body;
    const result = await friendService.photo(req.user.id, visitorPetId, hostPetId);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.history = async (req, res) => {
  try {
    const { petId } = req.query;
    const list = await friendService.getVisitHistory(petId, req.query.limit);
    return success(res, list);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};

exports.hire = async (req, res) => {
  try {
    const { myPetId, friendPetId, jobId } = req.body;
    const result = await friendService.hireForJob(req.user.id, myPetId, friendPetId, jobId);
    return success(res, result);
  } catch (err) {
    return error(res, err.code || 5001, err.message);
  }
};
