const crypto = require('crypto');
const { Op } = require('sequelize');
const { Order, OrderItem, Product } = require('../models');
const { Pet } = require('../../pet-game/models');
const { sequelize } = require('../../../config/database');
const inventoryService = require('./inventory.service');

function generateOrderNo() {
  const ts = Date.now().toString();
  const rand = crypto.randomBytes(4).toString('hex');
  return `ORD${ts}${rand}`.slice(0, 28);
}

// 创建订单：扣金币 + 入库存
async function createOrder(userId, items, petId, remark) {
  const t = await sequelize.transaction();
  try {
    // 1. 锁定宠物
    const pet = await Pet.findOne({
      where: { id: petId, userId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });
    if (!pet) {
      await t.rollback();
      const err = new Error('宠物不存在或不属于您');
      err.code = 7107;
      throw err;
    }

    // 2. 查询商品并计算总价
    const productIds = items.map((i) => i.productId);
    const products = await Product.findAll({
      where: { id: productIds, status: 1 },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });
    if (products.length !== productIds.length) {
      await t.rollback();
      const err = new Error('部分商品不存在或已下架');
      err.code = 7003;
      throw err;
    }

    let totalAmount = 0;
    const orderItemsData = [];
    for (const item of items) {
      const product = products.find((p) => p.id === item.productId);
      if (product.stock < item.quantity) {
        await t.rollback();
        const err = new Error(`商品 ${product.name} 库存不足`);
        err.code = 7002;
        throw err;
      }
      const subtotal = parseFloat(product.price) * item.quantity;
      totalAmount += subtotal;
      orderItemsData.push({
        productId: product.id,
        productName: product.name,
        productImage: product.image,
        price: product.price,
        quantity: item.quantity,
        subtotal,
      });
    }

    // 3. 校验金币
    if (pet.coins < totalAmount) {
      await t.rollback();
      const err = new Error('金币不足');
      err.code = 7001;
      throw err;
    }

    // 4. 扣金币 + 扣库存
    await pet.update({ coins: pet.coins - totalAmount }, { transaction: t });
    for (const product of products) {
      const item = items.find((i) => i.productId === product.id);
      await product.update(
        { stock: product.stock - item.quantity, salesCount: product.salesCount + item.quantity },
        { transaction: t }
      );
    }

    // 5. 创建订单
    const order = await Order.create({
      orderNo: generateOrderNo(),
      userId,
      totalAmount,
      status: 'completed',
      paymentMethod: 'coins',
      paidAt: new Date(),
      remark,
    }, { transaction: t });

    for (const oi of orderItemsData) {
      await OrderItem.create({ ...oi, orderId: order.id }, { transaction: t });
    }

    await t.commit();

    // 6. 入用户库存（事务外，因为 increment 自身原子）
    for (const item of items) {
      await inventoryService.addStock(userId, item.productId, item.quantity);
    }

    return order.reload({ include: [{ model: OrderItem, as: 'items' }] });
  } catch (err) {
    if (!err.connection) {
      // 已 rollback 或非事务错误
    }
    throw err;
  }
}

async function getUserOrders(userId, { page = 1, pageSize = 10 }) {
  const { count, rows } = await Order.findAndCountAll({
    where: { userId },
    include: [{ model: OrderItem, as: 'items' }],
    order: [['createdAt', 'DESC']],
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  return { list: rows, pagination: { total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) } };
}

async function getOrderDetail(userId, orderId) {
  const order = await Order.findOne({
    where: { id: orderId, userId },
    include: [{ model: OrderItem, as: 'items' }],
  });
  return order;
}

module.exports = { createOrder, getUserOrders, getOrderDetail };
