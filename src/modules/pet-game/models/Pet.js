const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Pet = sequelize.define(
  'Pet',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      field: 'user_id',
      allowNull: false,
      comment: '所属用户',
    },
    speciesId: {
      type: DataTypes.INTEGER,
      field: 'species_id',
      allowNull: false,
      comment: '物种 ID',
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '宠物昵称',
    },
    // 定制形象 JSON：{ color, headAccessory, bodyAccessory }
    appearance: {
      type: DataTypes.JSON,
      allowNull: false,
      comment: '定制形象',
    },
    // 等级与经验
    level: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
    },
    exp: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '当前经验值',
    },
    // 金币（宠物账户，用于购买商品）
    coins: {
      type: DataTypes.INTEGER,
      defaultValue: 100,
      comment: '初始 100 金币',
    },
    // 三大属性
    satiety: {
      type: DataTypes.INTEGER,
      defaultValue: 80,
      comment: '饱食度 0-100，定时下降',
    },
    mood: {
      type: DataTypes.INTEGER,
      defaultValue: 80,
      comment: '心情值 0-100，定时下降',
    },
    stamina: {
      type: DataTypes.INTEGER,
      defaultValue: 100,
      comment: '体力值 0-100，任务消耗',
    },
    // 上次互动时间
    lastFedAt: {
      type: DataTypes.DATE,
      field: 'last_fed_at',
      allowNull: true,
    },
    lastPlayedAt: {
      type: DataTypes.DATE,
      field: 'last_played_at',
      allowNull: true,
    },
    lastTaskAt: {
      type: DataTypes.DATE,
      field: 'last_task_at',
      allowNull: true,
    },
    // 状态：idle（空闲）/ busy（忙碌，如做任务中）
    status: {
      type: DataTypes.ENUM('idle', 'busy', 'sleeping'),
      defaultValue: 'idle',
    },
    // 心情 emoji（动态根据 mood 值显示）
    moodState: {
      type: DataTypes.VIRTUAL,
      get() {
        const m = this.mood;
        if (m >= 80) return '😄';
        if (m >= 60) return '🙂';
        if (m >= 40) return '😐';
        if (m >= 20) return '😢';
        return '😭';
      },
    },
  },
  {
    tableName: 'pets',
    underscored: true,
    timestamps: true,
  }
);

module.exports = Pet;
