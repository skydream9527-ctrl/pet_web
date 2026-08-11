const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const BattleRecord = sequelize.define('BattleRecord', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    field: 'user_id',
    allowNull: false,
  },
  petId: {
    type: DataTypes.INTEGER,
    field: 'pet_id',
    allowNull: false,
  },
  opponentId: {
    type: DataTypes.INTEGER,
    field: 'opponent_id',
    allowNull: false,
  },
  result: {
    type: DataTypes.ENUM('win', 'lose', 'draw'),
    allowNull: false,
  },
  petPower: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '战斗时宠物战力',
  },
  oppPower: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '战斗时对手战力',
  },
  winRate: {
    type: DataTypes.FLOAT,
    allowNull: true,
    comment: '本次胜率',
  },
  coinsEarned: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  expEarned: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  attrGained: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  streakAfter: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'streak_after',
    comment: '战斗后连胜数',
  },
  foughtAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: 'fought_at',
  },
}, {
  tableName: 'battle_records',
  underscored: true,
  timestamps: true,
});

module.exports = BattleRecord;
