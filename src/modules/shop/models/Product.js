const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Product = sequelize.define(
  'Product',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    categoryId: {
      type: DataTypes.INTEGER,
      field: 'category_id',
      allowNull: false,
      comment: '所属分类',
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '商品名称',
    },
    subtitle: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: '副标题',
    },
    type: {
      type: DataTypes.ENUM('food', 'toy', 'accessory'),
      allowNull: false,
      defaultValue: 'food',
      comment: '商品类型：food=食物 toy=玩具 accessory=装饰品',
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      comment: '售价（金币）',
    },
    originalPrice: {
      type: DataTypes.DECIMAL(10, 2),
      field: 'original_price',
      allowNull: true,
      comment: '原价',
    },
    image: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: '商品主图 URL',
    },
    images: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '商品图片数组',
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: '库存',
    },
    salesCount: {
      type: DataTypes.INTEGER,
      field: 'sales_count',
      defaultValue: 0,
      comment: '销量',
    },
    rating: {
      type: DataTypes.DECIMAL(2, 1),
      defaultValue: 5.0,
      comment: '评分',
    },
    // 对宠物的影响：{ target: 'satiety'|'mood', value: 30 }
    effect: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '对宠物的影响，如 { target: "satiety", value: 30 }',
    },
    // 装饰品的定制选项：{ slot: "hat", assetId: "hat_001" }
    customization: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '装饰品定制选项',
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: 1,
      comment: '1=上架 0=下架',
    },
    tags: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '标签数组',
    },
  },
  {
    tableName: 'shop_products',
    underscored: true,
    timestamps: true,
  }
);

module.exports = Product;
