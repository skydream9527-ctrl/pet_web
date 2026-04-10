const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const History = sequelize.define(
  'History',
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
    viewedAt: {
      type: DataTypes.DATE,
      field: 'viewed_at',
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'browse_history',
    underscored: true,
    timestamps: false,
  }
);

module.exports = History;
