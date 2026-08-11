const { MiniGame } = require('../models');

async function initGameSeed() {
  const games = [
    { name: '牛翔赛跑', emoji: '🏃', description: '每日免费 1 次的赛跑游戏', type: 'race', staminaCost: 10, satietyCost: 360, cleanlinessCost: 0, dailyFreeLimit: 1, rewardCoinsMin: 10, rewardCoinsMax: 30, requireLevel: 1, attrBonus: { force: 1, intelligence: 0, charm: 0 } },
    { name: '搬水果', emoji: '🍎', description: '搬水果可获得武力加成', type: 'action', staminaCost: 5, satietyCost: 360, cleanlinessCost: 0, dailyFreeLimit: 10, rewardCoinsMin: 0, rewardCoinsMax: 15, requireLevel: 1, attrBonus: { force: 1, intelligence: 0, charm: 0 } },
    { name: '灌溉王', emoji: '💧', description: '灌溉王可获得智力加成', type: 'puzzle', staminaCost: 5, satietyCost: 360, cleanlinessCost: 0, dailyFreeLimit: 10, rewardCoinsMin: 0, rewardCoinsMax: 15, requireLevel: 1, attrBonus: { force: 0, intelligence: 1, charm: 0 } },
    { name: '杂技抛伞', emoji: '☂️', description: '杂技抛伞可获得魅力加成', type: 'arcade', staminaCost: 5, satietyCost: 0, cleanlinessCost: 720, dailyFreeLimit: 10, rewardCoinsMin: 0, rewardCoinsMax: 15, requireLevel: 1, attrBonus: { force: 0, intelligence: 0, charm: 1 } },
    { name: '连连看', emoji: '🃏', description: '每日免费 1 次的连连看', type: 'puzzle', staminaCost: 5, satietyCost: 0, cleanlinessCost: 360, dailyFreeLimit: 1, rewardCoinsMin: 30, rewardCoinsMax: 80, requireLevel: 1, attrBonus: { force: 0, intelligence: 1, charm: 0 } },
    { name: '冒险岛', emoji: '🏝️', description: '20 级以上免费无限次关卡制探险', type: 'action', staminaCost: 15, satietyCost: 720, cleanlinessCost: 720, dailyFreeLimit: 999, rewardCoinsMin: 20, rewardCoinsMax: 100, requireLevel: 20, attrBonus: { force: 2, intelligence: 2, charm: 2 } },
    { name: '武道馆比武', emoji: '⚔️', description: '6 级以上每日免费 5 次 PK', type: 'battle', staminaCost: 10, satietyCost: 0, cleanlinessCost: 720, dailyFreeLimit: 5, rewardCoinsMin: 10, rewardCoinsMax: 30, requireLevel: 6, attrBonus: { force: 2, intelligence: 0, charm: 0 } },
    { name: '欢乐谷', emoji: '🎢', description: '15 级以上免费，积分换属性', type: 'arcade', staminaCost: 10, satietyCost: 360, cleanlinessCost: 360, dailyFreeLimit: 5, rewardCoinsMin: 15, rewardCoinsMax: 50, requireLevel: 15, attrBonus: { force: 0, intelligence: 0, charm: 2 } },
    { name: '寻宝乐园', emoji: '🗺️', description: '10 级以上周末免费 1 次，可能倒扣属性', type: 'puzzle', staminaCost: 10, satietyCost: 360, cleanlinessCost: 360, dailyFreeLimit: 1, rewardCoinsMin: 0, rewardCoinsMax: 200, requireLevel: 10, attrBonus: { force: 1, intelligence: 1, charm: 1 } },
    { name: '打元宵', emoji: '🥮', description: '5 级以上每 20 成长点免费 1 次', type: 'arcade', staminaCost: 5, satietyCost: 360, cleanlinessCost: 360, dailyFreeLimit: 3, rewardCoinsMin: 5, rewardCoinsMax: 30, requireLevel: 5, attrBonus: { force: 0, intelligence: 0, charm: 1 } },
  ];

  for (const g of games) {
    await MiniGame.findOrCreate({
      where: { name: g.name },
      defaults: { ...g, status: 1 },
    });
  }

  console.log('✅ Game seed completed: ' + games.length + ' games');
}

module.exports = { initGameSeed };
