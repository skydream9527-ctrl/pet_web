const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Marriage = sequelize.define(
  'Marriage',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    proposerPetId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '求婚方宠物 ID',
    },
    targetPetId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '被求婚方宠物 ID',
    },
    ringId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '戒指 ID',
    },
    ringName: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '戒指名称',
    },
    loveValue: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      comment: '爱情值',
    },
    status: {
      type: DataTypes.ENUM('proposing', 'married', 'divorced', 'declined'),
      defaultValue: 'proposing',
      allowNull: false,
      comment: '婚姻状态: 求婚中/已婚/离婚/拒绝',
    },
    generation: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      allowNull: false,
      comment: '婚姻代数',
    },
    marriedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '结婚时间',
    },
    divorcedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '离婚时间',
    },
  },
  {
    tableName: 'marriages',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['proposerPetId'] },
      { fields: ['targetPetId'] },
      { fields: ['status'] },
    ],
  }
);

module.exports = Marriage;
