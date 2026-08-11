const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Friendship = sequelize.define(
  'Friendship',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userAId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '发起方',
    },
    userBId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '接收方',
    },
    status: {
      type: DataTypes.ENUM('pending', 'active', 'blocked', 'declined'),
      defaultValue: 'pending',
      allowNull: false,
      comment: '好友状态: 待处理/已激活/已拉黑/已拒绝',
    },
    intimacy: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      validate: { min: 0, max: 100 },
      comment: '亲密度 0-100',
    },
    lastInteractionAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '最近互动时间',
    },
  },
  {
    tableName: 'friendships',
    underscored: true,
    timestamps: true,
    indexes: [
      { unique: true, fields: ['userAId', 'userBId'] },
      { fields: ['status'] },
    ],
  }
);

module.exports = Friendship;
