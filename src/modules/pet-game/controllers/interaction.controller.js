const { success, error } = require('../../../utils/response');
const interactionService = require('../services/interaction.service');

async function feed(req, res) {
  try {
    const { productId } = req.body;
    const result = await interactionService.feed(req.user.id, req.params.id, productId);
    return success(res, result, '喂食成功');
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

async function play(req, res) {
  try {
    const { productId } = req.body;
    const result = await interactionService.play(req.user.id, req.params.id, productId);
    return success(res, result, '玩耍成功');
  } catch (err) {
    const code = err.code || 5001;
    return error(res, code, err.message, code === 5001 ? 500 : 400);
  }
}

module.exports = { feed, play };
