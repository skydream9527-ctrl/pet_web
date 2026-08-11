const { Cosmetic } = require('../models');

async function initCosmeticSeed() {
  const cosmetics = [
    // 头部
    { name: '皇冠', slot: 'head', category: 'accessory', rarity: 'legendary', emoji: '\u{1F451}', price: 500, requireLevel: 15, effect: { mood: 10 }, setId: 'flame_knight', setName: '烈焰骑士' },
    { name: '草帽', slot: 'head', category: 'accessory', rarity: 'common', emoji: '\u{1F452}', price: 50, requireLevel: 10, effect: { mood: 2 }, setId: 'flame_knight', setName: '烈焰骑士' },
    { name: '棒球帽', slot: 'head', category: 'accessory', rarity: 'common', emoji: '\u{1F9E2}', price: 80, requireLevel: 10, effect: { mood: 3 }, setId: 'ice_mage', setName: '寒冰法师' },

    // 面部
    { name: '墨镜', slot: 'face', category: 'accessory', rarity: 'rare', emoji: '\u{1F576}\u{FE0F}', price: 150, requireLevel: 12, effect: { mood: 5 }, setId: 'ice_mage', setName: '寒冰法师' },
    { name: '眼镜', slot: 'face', category: 'accessory', rarity: 'common', emoji: '\u{1F453}', price: 60, requireLevel: 10, effect: { mood: 2 }, setId: 'star_idol', setName: '星辰偶像' },

    // 颈部
    { name: '红领巾', slot: 'neck', category: 'accessory', rarity: 'rare', emoji: '\u{1F9E3}', price: 100, requireLevel: 10, effect: { mood: 4 }, setId: 'star_idol', setName: '星辰偶像' },
    { name: '钻石项链', slot: 'neck', category: 'accessory', rarity: 'epic', emoji: '\u{1F48E}', price: 800, requireLevel: 20, effect: { mood: 15, cleanliness: 5 }, setId: 'forest_guardian', setName: '森林守护' },

    // 身体
    { name: '礼服', slot: 'body', category: 'clothes', rarity: 'rare', emoji: '\u{1F935}', price: 300, requireLevel: 12, effect: { mood: 8 }, setId: 'forest_guardian', setName: '森林守护' },
    { name: '公主裙', slot: 'body', category: 'clothes', rarity: 'rare', emoji: '\u{1F457}', price: 300, requireLevel: 12, effect: { mood: 8 }, setId: 'phantom_thief', setName: '幻影怪盗' },
    { name: '披风', slot: 'body', category: 'clothes', rarity: 'epic', emoji: '\u{1F9B8}', price: 500, requireLevel: 18, effect: { mood: 12, stamina: 5 }, setId: 'phantom_thief', setName: '幻影怪盗' },
    { name: 'T恤', slot: 'body', category: 'clothes', rarity: 'common', emoji: '\u{1F455}', price: 50, requireLevel: 10, effect: { mood: 2 } },

    // 脚部
    { name: '运动鞋', slot: 'feet', category: 'clothes', rarity: 'common', emoji: '\u{1F45F}', price: 80, requireLevel: 10, effect: { stamina: 5 } },
    { name: '皮鞋', slot: 'feet', category: 'clothes', rarity: 'rare', emoji: '\u{1F45E}', price: 150, requireLevel: 12, effect: { mood: 4 } },
    { name: '水晶鞋', slot: 'feet', category: 'clothes', rarity: 'legendary', emoji: '\u{1F460}', price: 600, requireLevel: 20, effect: { mood: 15 } },

    // 背部
    { name: '翅膀', slot: 'back', category: 'accessory', rarity: 'legendary', emoji: '\u{1F98B}', price: 1000, requireLevel: 25, effect: { mood: 20, stamina: 10 } },
    { name: '小书包', slot: 'back', category: 'accessory', rarity: 'common', emoji: '\u{1F392}', price: 100, requireLevel: 10, effect: { mood: 3 } },

    // 手部
    { name: '魔法棒', slot: 'handL', category: 'accessory', rarity: 'epic', emoji: '\u{1FA84}', price: 400, requireLevel: 15, effect: { mood: 10 } },
    { name: '花束', slot: 'handR', category: 'accessory', rarity: 'rare', emoji: '\u{1F490}', price: 200, requireLevel: 12, effect: { mood: 7 } },

    // 背景
    { name: '彩虹背景', slot: 'background', category: 'background', rarity: 'epic', emoji: '\u{1F308}', price: 500, requireLevel: 15, effect: { mood: 10 } },
    { name: '星空背景', slot: 'background', category: 'background', rarity: 'legendary', emoji: '\u{2728}', price: 1200, requireLevel: 25, effect: { mood: 20, satiety: 5 } },
  ];

  for (const c of cosmetics) {
    await Cosmetic.findOrCreate({
      where: { name: c.name },
      defaults: { ...c, status: 1 },
    });
  }

  console.log('\u2705 Cosmetic seed completed: ' + cosmetics.length + ' cosmetics');
}

module.exports = { initCosmeticSeed };
