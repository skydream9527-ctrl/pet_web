const { success, error } = require('../../../utils/response');
const inventoryService = require('../services/inventory.service');

async function getMyItems(req, res) {
  try {
    const items = await inventoryService.getUserInventory(req.user.id);
    return success(res, items);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

module.exports = { getMyItems };
