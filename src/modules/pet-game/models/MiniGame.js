const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const MiniGame = sequelize.define(
  'MiniGame',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '游戏名称',
    },
    emoji: {
      type: DataTypes.STRING(10),
      defaultValue: '🎮',
      comment: 'emoji 图标',
    },
    description: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: '游戏描述',
    },
    type: {
      type: DataTypes.ENUM('race', 'puzzle', 'action', 'arcade', 'battle'),
      allowNull: false,
      comment: '游戏类型: 赛跑/解谜/动作/街机/对战',
    },
    attrBonus: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {},
      comment: '胜利战力加成 { force, intelligence, charm }',
    },
    staminaCost: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      allowNull: false,
      comment: '体力消耗',
    },
    satietyCost: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      allowNull: false,
      comment: '饱食度消耗',
    },
    cleanlinessCost: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      allowNull: false,
      comment: '清洁度消耗',
    },
    dailyFreeLimit: {
      type: DataTypes.INTEGER,
      defaultValue: 10,
      allowNull: false,
      comment: '每日免费次数',
    },
    rewardCoinsMin: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      comment: '最小金币奖励',
    },
    rewardCoinsMax: {
      type: DataTypes.INTEGER,
      defaultValue: 15,
      allowNull: false,
      comment: '最大金币奖励',
    },
    rewardExpMin: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      comment: '最小经验奖励',
    },
    rewardExpMax: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      allowNull: false,
      comment: '最大经验奖励',
    },
    requireLevel: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      allowNull: false,
      comment: '等级要求',
    },
    status: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      allowNull: false,
      comment: '1=开放 0=关闭',
    },
  },
  {
    tableName: 'pet_minigames',
    underscored: true,
    timestamps: true,
  }
);

module.exports = MiniGame;
