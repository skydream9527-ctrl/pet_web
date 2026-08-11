const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const PetSpecies = sequelize.define(
  'PetSpecies',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '物种名称，如：橘猫、柴犬',
    },
    emoji: {
      type: DataTypes.STRING(10),
      allowNull: false,
      comment: '代表 emoji',
    },
    category: {
      type: DataTypes.ENUM('cat', 'dog', 'bird', 'rabbit', 'fantasy'),
      allowNull: false,
      comment: '宠物大类',
    },
    rarity: {
      type: DataTypes.ENUM('common', 'rare', 'epic', 'legendary'),
      defaultValue: 'common',
      comment: '稀有度',
    },
    description: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    // 基础属性模板
    baseStats: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {
        maxSatiety: 100,
        maxMood: 100,
        maxStamina: 100,
        maxCleanliness: 100,
      },
      comment: '基础属性 { maxSatiety, maxMood, maxStamina, maxCleanliness }',
    },
    // 成长阶段形象
    stages: {
      type: DataTypes.JSON,
      defaultValue: {
        egg: '🥚',
        juvenile: '🐣',
        youth: '🐥',
        adult: '🐧',
        mature: '🐧✨',
      },
    },
    // 可选的定制颜色
    availableColors: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '可选颜色数组',
    },
    // 可选的配饰槽位
    availableSlots: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '可定制槽位 ["head","body","accessory"]',
    },
    // 领养所需金币（0=免费）
    adoptCost: {
      type: DataTypes.DECIMAL(10, 2),
      field: 'adopt_cost',
      defaultValue: 0,
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: 1,
      comment: '1=可领养 0=已下架',
    },
  },
  {
    tableName: 'pet_species',
    underscored: true,
    timestamps: true,
  }
);

module.exports = PetSpecies;
