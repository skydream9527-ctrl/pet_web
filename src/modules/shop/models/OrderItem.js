const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const OrderItem = sequelize.define(
  'OrderItem',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    orderId: {
      type: DataTypes.INTEGER,
      field: 'order_id',
      allowNull: false,
    },
    productId: {
      type: DataTypes.INTEGER,
      field: 'product_id',
      allowNull: false,
    },
    productName: {
      type: DataTypes.STRING(100),
      field: 'product_name',
      allowNull: false,
      comment: '下单时商品名称快照',
    },
    productImage: {
      type: DataTypes.STRING(500),
      field: 'product_image',
      allowNull: true,
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: '下单时单价快照',
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: '小计 = price * quantity',
    },
  },
  {
    tableName: 'shop_order_items',
    underscored: true,
    timestamps: true,
  }
);

module.exports = OrderItem;
