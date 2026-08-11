const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const CosmeticSet = sequelize.define(
  'CosmeticSet',
  {
    id: {
      type: DataTypes.STRING(30),
      primaryKey: true,
      comment: '套装 ID（如 flame_knight）',
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '套装显示名',
    },
    rarity: {
      type: DataTypes.ENUM('common', 'rare', 'epic', 'legendary'),
      allowNull: false,
      comment: '稀有度: 普通/稀有/史诗/传说',
    },
    slots: {
      type: DataTypes.JSON,
      allowNull: false,
      comment: '套装覆盖的部位列表',
    },
    tiers: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {},
      comment: '各档位触发特效 {"2":{...},"4":{...},"6":{...},"9":{...}}',
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    status: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      allowNull: false,
    },
  },
  {
    tableName: 'pet_cosmetic_sets',
    underscored: true,
    timestamps: true,
  }
);

module.exports = CosmeticSet;
