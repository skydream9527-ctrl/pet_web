const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const VirtualOpponent = sequelize.define('VirtualOpponent', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: '对手名称',
  },
  avatar: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '头像 URL 或 emoji',
  },
  difficulty: {
    type: DataTypes.ENUM('easy', 'normal', 'hard', 'elite', 'boss'),
    allowNull: false,
    comment: '难度档位',
  },
  powerLevel: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '战力评分（用于匹配）',
  },
  attrs: {
    type: DataTypes.JSON,
    allowNull: false,
    comment: 'NPC 战力属性 { force, intelligence, charm }',
  },
  rewardCoins: {
    type: DataTypes.INTEGER,
    defaultValue: 20,
    allowNull: false,
  },
  rewardExp: {
    type: DataTypes.INTEGER,
    defaultValue: 10,
    allowNull: false,
  },
  rewardAttrBonus: {
    type: DataTypes.JSON,
    defaultValue: {},
    comment: '胜利后小概率获得的战力加成',
  },
  winRateBonus: {
    type: DataTypes.FLOAT,
    defaultValue: 0.1,
    allowNull: false,
    comment: 'NPC 基础胜率偏置',
  },
  description: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  status: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    allowNull: false,
    comment: '1=可用 0=禁用',
  },
}, {
  tableName: 'virtual_opponents',
  underscored: true,
  timestamps: true,
});

module.exports = VirtualOpponent;
