const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const PetVisit = sequelize.define(
  'PetVisit',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    visitorPetId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '访客宠物 ID',
    },
    hostPetId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '主人宠物 ID',
    },
    action: {
      type: DataTypes.ENUM('visit', 'feed', 'play', 'photo'),
      allowNull: false,
      comment: '互动类型: 串门/投喂/玩耍/合拍',
    },
    reward: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '互动奖励',
    },
    visitedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: '访问时间',
    },
  },
  {
    tableName: 'pet_visits',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['visitorPetId'] },
      { fields: ['hostPetId'] },
    ],
  }
);

module.exports = PetVisit;
