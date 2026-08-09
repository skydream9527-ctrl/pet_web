const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Category = sequelize.define(
  'Category',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '分类名称',
    },
    parentId: {
      type: DataTypes.INTEGER,
      field: 'parent_id',
      allowNull: true,
      comment: '父分类 ID，null 表示顶级分类',
    },
    icon: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: '分类图标 URL',
    },
    sort: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '排序，越大越靠前',
    },
    status: {
      type: DataTypes.TINYINT,
      defaultValue: 1,
      comment: '1=启用 0=禁用',
    },
  },
  {
    tableName: 'shop_categories',
    underscored: true,
    timestamps: true,
  }
);

module.exports = Category;
