const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Task = sequelize.define(
  'Task',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '任务名称',
    },
    description: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    category: {
      type: DataTypes.ENUM('errand', 'performance', 'training', 'adventure'),
      allowNull: false,
      comment: '任务类别：跑腿/表演/训练/冒险',
    },
    // 任务时长（秒）
    duration: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '任务时长（秒）',
    },
    // 体力消耗
    staminaCost: {
      type: DataTypes.INTEGER,
      field: 'stamina_cost',
      allowNull: false,
      defaultValue: 10,
    },
    // 最低饱食度要求
    minSatiety: {
      type: DataTypes.INTEGER,
      field: 'min_satiety',
      defaultValue: 20,
    },
    // 奖励
    coinReward: {
      type: DataTypes.INTEGER,
      field: 'coin_reward',
      allowNull: false,
      defaultValue: 0,
    },
    expReward: {
      type: DataTypes.INTEGER,
      field: 'exp_reward',
      defaultValue: 5,
    },
    // 等级要求
    requiredLevel: {
      type: DataTypes.INTEGER,
      field: 'required_level',
      defaultValue: 1,
    },
    // 难度
    difficulty: {
      type: DataTypes.ENUM('easy', 'normal', 'hard'),
      defaultValue: 'easy',
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: 1,
    },
  },
  {
    tableName: 'pet_tasks',
    underscored: true,
    timestamps: true,
  }
);

module.exports = Task;
