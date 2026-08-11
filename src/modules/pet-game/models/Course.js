const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Course = sequelize.define(
  'Course',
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
    stage: {
      type: DataTypes.ENUM('primary', 'middle', 'college'),
      allowNull: false,
      comment: '小学/中学/大学',
    },
    category: {
      type: DataTypes.ENUM('force', 'intelligence', 'charm'),
      allowNull: false,
      comment: '武力/智力/魅力',
    },
    subject: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '具体科目: 体育/语文/美术等',
    },
    totalLessons: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 8,
      comment: '总节数: 小学8 / 中学20 / 大学40',
    },
    lessonDuration: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 45,
      comment: '单节时长（分钟）',
    },
    costPerLesson: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 5,
      comment: '每节费用（元宝）',
    },
    scholarship: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 20,
      comment: '毕业奖学金',
    },
    attrBonus: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {},
      comment: '毕业战力加成 { force, intelligence, charm }',
    },
    status: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      allowNull: false,
      comment: '1=开放 0=关闭',
    },
  },
  {
    tableName: 'pet_courses',
    underscored: true,
    timestamps: true,
    indexes: [{ fields: ['stage', 'category'] }],
  }
);

module.exports = Course;
