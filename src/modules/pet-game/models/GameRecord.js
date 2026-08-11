const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const GameRecord = sequelize.define(
  'GameRecord',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '所属用户',
    },
    petId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '所属宠物',
    },
    gameId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '游戏 ID',
    },
    score: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      comment: '得分',
    },
    result: {
      type: DataTypes.ENUM('win', 'lose', 'draw'),
      allowNull: false,
      comment: '比赛结果',
    },
    coinsEarned: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      comment: '获得金币',
    },
    expEarned: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      comment: '获得经验',
    },
    attrGained: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '属性获得',
    },
    playedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: '游戏时间',
    },
    isFreePlay: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false,
      comment: '是否免费次数',
    },
  },
  {
    tableName: 'pet_game_records',
    underscored: true,
    timestamps: true,
  }
);

module.exports = GameRecord;
