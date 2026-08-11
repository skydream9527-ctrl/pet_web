const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Cosmetic = sequelize.define(
  'Cosmetic',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '装扮名称',
    },
    slot: {
      type: DataTypes.ENUM('head', 'face', 'neck', 'body', 'feet', 'back', 'handL', 'handR', 'background'),
      allowNull: false,
      comment: '部位: 头部/面部/颈部/身体/脚部/背部/左手/右手/背景',
    },
    category: {
      type: DataTypes.ENUM('clothes', 'accessory', 'background', 'special'),
      allowNull: false,
      defaultValue: 'clothes',
      comment: '类别: 服装/配饰/背景/特殊',
    },
    rarity: {
      type: DataTypes.ENUM('common', 'rare', 'epic', 'legendary'),
      allowNull: false,
      defaultValue: 'common',
      comment: '稀有度: 普通/稀有/史诗/传说',
    },
    setId: {
      type: DataTypes.STRING(30),
      field: 'set_id',
      allowNull: true,
      comment: '所属套装 ID',
    },
    setName: {
      type: DataTypes.STRING(50),
      field: 'set_name',
      allowNull: true,
      comment: '所属套装显示名',
    },
    emoji: {
      type: DataTypes.STRING(10),
      defaultValue: '👕',
      comment: 'emoji 图标',
    },
    image: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: '图片 URL',
    },
    effect: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '装扮效果（如 mood+5）',
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      comment: '价格（元宝）',
    },
    requireLevel: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 10,
      comment: '等级要求（10 级解锁装扮）',
    },
    source: {
      type: DataTypes.STRING(20),
      defaultValue: 'shop',
      comment: '来源: shop/task/event',
    },
    status: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      allowNull: false,
      comment: '1=可购买 0=下架',
    },
  },
  {
    tableName: 'pet_cosmetics',
    underscored: true,
    timestamps: true,
  }
);

module.exports = Cosmetic;
