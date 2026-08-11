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
    totalExp: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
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
    // 清洁度
    cleanliness: {
      type: DataTypes.FLOAT,
      defaultValue: 80,
      allowNull: false,
      validate: { min: 0, max: 200 },
    },
    // 健康值
    health: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      allowNull: false,
      validate: { min: 0, max: 5 },
    },
    // 世代与性别
    generation: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      allowNull: false,
    },
    gender: {
      type: DataTypes.ENUM('male', 'female'),
      allowNull: true,
    },
    // 三大战力属性
    force: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      allowNull: false,
      comment: '武力（基础 5）',
    },
    intelligence: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      allowNull: false,
      comment: '智力（基础 5）',
    },
    charm: {
      type: DataTypes.INTEGER,
      defaultValue: 5,
      allowNull: false,
      comment: '魅力（基础 5）',
    },
    // 对战记录
    battleStats: {
      type: DataTypes.JSON,
      defaultValue: { win: 0, lose: 0, draw: 0, streak: 0, bestStreak: 0 },
      comment: '对战记录',
    },
    // 出生蛋 ID（用于族谱追溯，领养宠物为 null）
    originEggId: {
      type: DataTypes.INTEGER,
      field: 'origin_egg_id',
      allowNull: true,
      comment: '出生蛋 ID',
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
    // 战力总和（同步计算）
    totalForce: {
      type: DataTypes.VIRTUAL,
      get() {
        return (this.force || 0) + (this.intelligence || 0) + (this.charm || 0);
      },
    },
    // 战斗力评分（用于匹配对手）
    battlePower: {
      type: DataTypes.VIRTUAL,
      get() {
        const base = (this.level || 1) * 10;
        const attr = this.totalForce || 0;
        const streakBonus = (this.battleStats && this.battleStats.streak) ? this.battleStats.streak * 5 : 0;
        return base + attr + streakBonus;
      },
    },
    // 成长阶段
    stage: {
      type: DataTypes.VIRTUAL,
      get() {
        const level = this.level;
        if (level <= 4) return 'egg';
        if (level <= 9) return 'juvenile';
        if (level <= 14) return 'youth';
        if (level <= 19) return 'adult';
        return 'mature';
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
