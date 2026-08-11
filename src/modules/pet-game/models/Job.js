const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Job = sequelize.define(
  'Job',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    emoji: {
      type: DataTypes.STRING(10),
      defaultValue: '\u{1F4BC}',
    },
    description: {
      type: DataTypes.STRING(200),
      allowNull: true,
    },
    requireLevel: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    requireEdu: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'none',
      comment: 'none/primary-single/primary-double/middle-single/middle-double/college-single/college-double/college-triple',
    },
    hourlyPay: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 20,
    },
    duration: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 60,
      comment: '工作时长（分钟）',
    },
    staminaCost: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 10,
    },
    attrBonus: {
      type: DataTypes.JSON,
      defaultValue: null,
      comment: '完成后的属性加成: {type:"force", value:1}',
    },
    status: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
    },
  },
  {
    tableName: 'pet_jobs',
    underscored: true,
    timestamps: true,
  }
);

module.exports = Job;
