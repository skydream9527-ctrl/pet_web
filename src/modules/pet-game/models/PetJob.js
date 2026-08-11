const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const PetJob = sequelize.define(
  'PetJob',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    petId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    jobId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    completesAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('working', 'completed', 'claimed', 'cancelled'),
      defaultValue: 'working',
      allowNull: false,
    },
    rewardClaimed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    jobSnapshot: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '任务开始时的快照（防篡改）',
    },
  },
  {
    tableName: 'pet_job_records',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['petId'] }, { fields: ['status'] }],
  }
);

module.exports = PetJob;
