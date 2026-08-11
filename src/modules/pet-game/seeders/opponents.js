'use strict';

const opponents = [
  // easy 难度（3 个）
  { name: '小混混',     avatar: '👊', difficulty: 'easy',   powerLevel: 50,  attrs: { force: 15, intelligence: 10, charm: 5 },  rewardCoins: 15, rewardExp: 8,  winRateBonus: 0.05, description: '街头常见的小角色' },
  { name: '流浪汉',     avatar: '🚶', difficulty: 'easy',   powerLevel: 80,  attrs: { force: 20, intelligence: 15, charm: 10 }, rewardCoins: 18, rewardExp: 10, winRateBonus: 0.05, description: '四海为家的浪人' },
  { name: '新手学徒',   avatar: '🧑‍🎓', difficulty: 'easy',   powerLevel: 100, attrs: { force: 25, intelligence: 25, charm: 15 }, rewardCoins: 20, rewardExp: 12, winRateBonus: 0.08, description: '初出茅庐的学徒' },

  // normal 难度（3 个）
  { name: '街头霸王',   avatar: '🥊', difficulty: 'normal', powerLevel: 150, attrs: { force: 50, intelligence: 30, charm: 20 }, rewardCoins: 25, rewardExp: 15, winRateBonus: 0.10, description: '称霸一方的拳手' },
  { name: '剑客',       avatar: '⚔️', difficulty: 'normal', powerLevel: 180, attrs: { force: 60, intelligence: 40, charm: 30 }, rewardCoins: 30, rewardExp: 18, winRateBonus: 0.10, description: '行侠仗义的剑客' },
  { name: '魔法师',     avatar: '🧙', difficulty: 'normal', powerLevel: 200, attrs: { force: 30, intelligence: 70, charm: 40 }, rewardCoins: 35, rewardExp: 20, winRateBonus: 0.12, description: '精通法术的法师' },

  // hard 难度（3 个）
  { name: '黑帮老大',   avatar: '🕶️', difficulty: 'hard',   powerLevel: 300, attrs: { force: 90, intelligence: 80, charm: 50 },  rewardCoins: 50, rewardExp: 30, winRateBonus: 0.20, description: '地下世界的统治者' },
  { name: '武僧',       avatar: '🧘', difficulty: 'hard',   powerLevel: 350, attrs: { force: 100, intelligence: 80, charm: 50 }, rewardCoins: 60, rewardExp: 35, winRateBonus: 0.20, description: '修行武学的僧人' },
  { name: '幻术师',     avatar: '🎴', difficulty: 'hard',   powerLevel: 400, attrs: { force: 80, intelligence: 120, charm: 60 }, rewardCoins: 70, rewardExp: 40, winRateBonus: 0.25, description: '操纵幻象的高手' },

  // elite 难度（3 个）
  { name: '武林盟主',   avatar: '👑', difficulty: 'elite',  powerLevel: 500, attrs: { force: 150, intelligence: 130, charm: 100 }, rewardCoins: 100, rewardExp: 60, winRateBonus: 0.30, description: '武林至尊' },
  { name: '大法师',     avatar: '🔮', difficulty: 'elite',  powerLevel: 650, attrs: { force: 100, intelligence: 200, charm: 120 }, rewardCoins: 120, rewardExp: 75, winRateBonus: 0.30, description: '魔法学院的院长' },
  { name: '皇家骑士',   avatar: '🛡️', difficulty: 'elite',  powerLevel: 800, attrs: { force: 200, intelligence: 150, charm: 150 }, rewardCoins: 150, rewardExp: 90, winRateBonus: 0.35, description: '王国的守护者' },

  // boss 难度（3 个）
  { name: '神秘 BOSS',  avatar: '💀', difficulty: 'boss',   powerLevel: 1000, attrs: { force: 300, intelligence: 300, charm: 300 }, rewardCoins: 300, rewardExp: 150, winRateBonus: 0.40, description: '传说中的强大存在' },
  { name: '魔龙',       avatar: '🐉', difficulty: 'boss',   powerLevel: 1200, attrs: { force: 400, intelligence: 200, charm: 200 }, rewardCoins: 350, rewardExp: 180, winRateBonus: 0.40, description: '远古巨龙' },
  { name: '武神',       avatar: '⚡', difficulty: 'boss',   powerLevel: 1500, attrs: { force: 400, intelligence: 400, charm: 400 }, rewardCoins: 500, rewardExp: 250, winRateBonus: 0.45, description: '武道之神的化身' },
];

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();
    await queryInterface.bulkInsert('virtual_opponents', opponents.map(o => ({
      name: o.name,
      avatar: o.avatar,
      difficulty: o.difficulty,
      power_level: o.powerLevel,
      attrs: JSON.stringify(o.attrs),
      reward_coins: o.rewardCoins,
      reward_exp: o.rewardExp,
      reward_attr_bonus: JSON.stringify({}),
      win_rate_bonus: o.winRateBonus,
      description: o.description,
      status: 1,
      created_at: now,
      updated_at: now,
    })));
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('virtual_opponents', null, {});
  },
};
