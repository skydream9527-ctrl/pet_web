const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Order = sequelize.define(
  'Order',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    orderNo: {
      type: DataTypes.STRING(32),
      field: 'order_no',
      unique: true,
      allowNull: false,
      comment: '订单号',
    },
    userId: {
      type: DataTypes.INTEGER,
      field: 'user_id',
      allowNull: false,
    },
    totalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      field: 'total_amount',
      allowNull: false,
      defaultValue: 0,
      comment: '订单总金额（金币）',
    },
    status: {
      type: DataTypes.ENUM('pending', 'paid', 'completed', 'cancelled', 'refunded'),
      allowNull: false,
      defaultValue: 'pending',
      comment: '订单状态',
    },
    paymentMethod: {
      type: DataTypes.STRING(20),
      field: 'payment_method',
      allowNull: true,
      comment: '支付方式：coins（金币）',
    },
    paidAt: {
      type: DataTypes.DATE,
      field: 'paid_at',
      allowNull: true,
    },
    remark: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
  },
  {
    tableName: 'shop_orders',
    underscored: true,
    timestamps: true,
  }
);

module.exports = Order;
