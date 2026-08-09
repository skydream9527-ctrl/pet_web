const { success, error, paginated } = require('../../../utils/response');
const orderService = require('../services/order.service');

async function getMyOrders(req, res) {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = Math.min(parseInt(req.query.pageSize, 10) || 10, 100);
    const result = await orderService.getUserOrders(req.user.id, { page, pageSize });
    return paginated(res, result.list, result.pagination);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function getOrder(req, res) {
  try {
    const order = await orderService.getOrderDetail(req.user.id, req.params.id);
    if (!order) return error(res, 7004, '订单不存在', 404);
    return success(res, order);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function createOrder(req, res) {
  try {
    const { items, petId, remark } = req.body;
    const order = await orderService.createOrder(req.user.id, items, petId, remark);
    return success(res, order, '下单成功', 201);
  } catch (err) {
    const code = err.code || 5001;
    const status = code === 5001 ? 500 : 400;
    return error(res, code, err.message, status);
  }
}

module.exports = { getMyOrders, getOrder, createOrder };
