const { CosmeticSet } = require('../models');

async function initCosmeticSetSeed() {
  const sets = [
    {
      id: 'flame_knight',
      name: '烈焰骑士',
      rarity: 'epic',
      slots: ['head', 'face', 'neck', 'body', 'feet', 'back', 'handL', 'handR', 'background'],
      tiers: {
        '2': { mood: 5, satiety: 5, desc: '烈焰初燃' },
        '4': { force: 3, intelligence: 1, charm: 1, desc: '焰心凝聚' },
        '6': { force: 8, intelligence: 3, charm: 3, mood: 10, desc: '烈焰附体' },
        '9': { force: 20, intelligence: 5, charm: 5, mood: 30, battlePowerBonus: 50, desc: '烈焰骑士·神装齐备' },
      },
      description: '烈焰之力加身的传奇骑士套装',
    },
    {
      id: 'ice_mage',
      name: '寒冰法师',
      rarity: 'epic',
      slots: ['head', 'face', 'neck', 'body', 'feet', 'back', 'handL', 'handR', 'background'],
      tiers: {
        '2': { mood: 5, stamina: 5, desc: '寒霜凝露' },
        '4': { force: 1, intelligence: 3, charm: 1, desc: '霜语低吟' },
        '6': { force: 3, intelligence: 8, charm: 3, mood: 10, desc: '冰封领域' },
        '9': { force: 5, intelligence: 20, charm: 5, mood: 30, battlePowerBonus: 50, desc: '寒冰法师·神装齐备' },
      },
      description: '操纵寒冰的法师套装',
    },
    {
      id: 'star_idol',
      name: '星辰偶像',
      rarity: 'legendary',
      slots: ['head', 'face', 'neck', 'body', 'feet', 'back', 'handL', 'handR', 'background'],
      tiers: {
        '2': { mood: 10, satiety: 5, desc: '星光初现' },
        '4': { force: 1, intelligence: 1, charm: 3, desc: '粉丝应援' },
        '6': { force: 3, intelligence: 3, charm: 8, mood: 15, desc: '万众瞩目' },
        '9': { force: 5, intelligence: 5, charm: 20, mood: 40, battlePowerBonus: 80, desc: '星辰偶像·神装齐备' },
      },
      description: '闪耀舞台的偶像套装',
    },
    {
      id: 'forest_guardian',
      name: '森林守护',
      rarity: 'rare',
      slots: ['head', 'face', 'neck', 'body', 'feet', 'back', 'handL', 'handR', 'background'],
      tiers: {
        '2': { mood: 5, cleanliness: 5, desc: '林间微风' },
        '4': { force: 2, intelligence: 2, charm: 2, desc: '自然之力' },
        '6': { force: 5, intelligence: 5, charm: 5, mood: 10, stamina: 10, desc: '森林之友' },
        '9': { force: 10, intelligence: 10, charm: 10, mood: 20, battlePowerBonus: 30, desc: '森林守护·神装齐备' },
      },
      description: '森林守护者套装',
    },
    {
      id: 'phantom_thief',
      name: '幻影怪盗',
      rarity: 'legendary',
      slots: ['head', 'face', 'neck', 'body', 'feet', 'back', 'handL', 'handR', 'background'],
      tiers: {
        '2': { mood: 5, stamina: 10, desc: '夜行衣' },
        '4': { force: 2, intelligence: 2, charm: 2, desc: '潜行术' },
        '6': { force: 5, intelligence: 5, charm: 5, mood: 10, battlePowerBonus: 20, desc: '怪盗现身' },
        '9': { force: 10, intelligence: 10, charm: 10, mood: 20, battlePowerBonus: 100, desc: '幻影怪盗·神装齐备' },
      },
      description: '神秘怪盗套装',
    },
  ];

  for (const s of sets) {
    await CosmeticSet.findOrCreate({
      where: { id: s.id },
      defaults: { ...s, status: 1 },
    });
  }

  console.log('✅ CosmeticSet seed completed: ' + sets.length + ' sets');
}

module.exports = { initCosmeticSetSeed };
