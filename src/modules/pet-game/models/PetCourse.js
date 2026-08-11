const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const PetCourse = sequelize.define(
  'PetCourse',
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
    courseId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    progress: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      comment: '已完成节数',
    },
    status: {
      type: DataTypes.ENUM('studying', 'graduated', 'dropped'),
      defaultValue: 'studying',
      allowNull: false,
    },
    enrolledAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    graduatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastStudyAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'pet_course_enrollments',
    underscored: true,
    timestamps: true,
    indexes: [{ unique: true, fields: ['petId', 'courseId'] }],
  }
);

module.exports = PetCourse;
