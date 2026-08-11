const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const PetEgg = sequelize.define(
  'PetEgg',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    parentIdA: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '父方宠物 ID（GG）',
    },
    parentIdB: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '母方宠物 ID（MM）',
    },
    marriageId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联的婚姻记录',
    },
    generation: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      allowNull: false,
      comment: '后代代数',
    },
    gender: {
      type: DataTypes.ENUM('male', 'female'),
      allowNull: false,
      comment: '性别',
    },
    inheritedAttrs: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '遗传属性 {force, intelligence, charm}',
    },
    speciesId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '物种 ID',
    },
    hatchProgress: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      validate: { min: 0, max: 100 },
      comment: '孵化进度 0-100',
    },
    status: {
      type: DataTypes.ENUM('incubating', 'hatched', 'abandoned'),
      defaultValue: 'incubating',
      allowNull: false,
      comment: '蛋状态: 孵化中/已孵化/已放弃',
    },
    hatchStartedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '开始孵化时间',
    },
    hatchedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '孵化完成时间',
    },
    hatchedPetId: {
      type: DataTypes.INTEGER,
      field: 'hatched_pet_id',
      allowNull: true,
      comment: '孵化出的宠物 ID',
    },
    ownerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '拥有者',
    },
  },
  {
    tableName: 'pet_eggs',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['ownerId'] },
      { fields: ['marriageId'] },
      { fields: ['status'] },
      { fields: ['hatched_pet_id'] },
    ],
  }
);

module.exports = PetEgg;
