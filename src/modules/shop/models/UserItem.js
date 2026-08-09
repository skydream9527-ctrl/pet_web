const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const UserItem = sequelize.define(
  'UserItem',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      field: 'user_id',
      allowNull: false,
    },
    productId: {
      type: DataTypes.INTEGER,
      field: 'product_id',
      allowNull: false,
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: '持有数量',
    },
  },
  {
    tableName: 'shop_user_items',
    underscored: true,
    timestamps: true,
    indexes: [
      { unique: true, fields: ['userId', 'productId'] },
    ],
  }
);

module.exports = UserItem;
