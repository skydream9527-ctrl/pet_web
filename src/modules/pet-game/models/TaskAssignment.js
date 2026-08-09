const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const TaskAssignment = sequelize.define(
  'TaskAssignment',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    petId: {
      type: DataTypes.INTEGER,
      field: 'pet_id',
      allowNull: false,
    },
    taskId: {
      type: DataTypes.INTEGER,
      field: 'task_id',
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('in_progress', 'completed', 'failed', 'cancelled'),
      allowNull: false,
      defaultValue: 'in_progress',
    },
    startedAt: {
      type: DataTypes.DATE,
      field: 'started_at',
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    completesAt: {
      type: DataTypes.DATE,
      field: 'completes_at',
      allowNull: false,
    },
    rewardClaimed: {
      type: DataTypes.BOOLEAN,
      field: 'reward_claimed',
      defaultValue: false,
    },
    // 任务快照
    taskSnapshot: {
      type: DataTypes.JSON,
      field: 'task_snapshot',
      allowNull: false,
      comment: '任务定义快照',
    },
  },
  {
    tableName: 'pet_task_assignments',
    underscored: true,
    timestamps: true,
  }
);

module.exports = TaskAssignment;
