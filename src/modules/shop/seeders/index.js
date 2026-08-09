const { Category, Product } = require('../models');

async function initShopSeed() {
  // 分类
  const categories = [
    { name: '食物', sort: 100 },
    { name: '玩具', sort: 90 },
    { name: '装饰品', sort: 80 },
  ];
  const categoryMap = {};
  for (const cat of categories) {
    const [row] = await Category.findOrCreate({
      where: { name: cat.name },
      defaults: cat,
    });
    categoryMap[cat.name] = row;
  }

  // 商品
  const products = [
    // 食物：恢复 satiety
    {
      name: '小鱼干',
      subtitle: '美味小鱼干，恢复 30 体力',
      type: 'food',
      categoryId: categoryMap['食物'].id,
      price: 10,
      originalPrice: 15,
      image: '🐟',
      description: '猫咪最爱的小鱼干，恢复 30 点饱食度',
      stock: 9999,
      effect: { target: 'satiety', value: 30 },
      tags: ['猫咪', '主食'],
    },
    {
      name: '狗骨头',
      subtitle: '磨牙神器，恢复 25 体力',
      type: 'food',
      categoryId: categoryMap['食物'].id,
      price: 8,
      originalPrice: 12,
      image: '🦴',
      description: '狗狗最爱的骨头，恢复 25 点饱食度',
      stock: 9999,
      effect: { target: 'satiety', value: 25 },
      tags: ['狗狗', '磨牙'],
    },
    {
      name: '高级猫粮',
      subtitle: '营养均衡，恢复 60 体力',
      type: 'food',
      categoryId: categoryMap['食物'].id,
      price: 30,
      originalPrice: 40,
      image: '🥫',
      description: '优质猫粮，恢复 60 点饱食度',
      stock: 500,
      effect: { target: 'satiety', value: 60 },
      tags: ['猫咪', '高级'],
    },
    // 玩具：恢复 mood
    {
      name: '逗猫棒',
      subtitle: '让猫咪开心，恢复 35 心情',
      type: 'toy',
      categoryId: categoryMap['玩具'].id,
      price: 15,
      originalPrice: 20,
      image: '🪶',
      description: '逗猫棒，恢复 35 点心情值',
      stock: 9999,
      effect: { target: 'mood', value: 35 },
      tags: ['猫咪', '互动'],
    },
    {
      name: '智能飞盘',
      subtitle: '狗狗最爱，恢复 40 心情',
      type: 'toy',
      categoryId: categoryMap['玩具'].id,
      price: 20,
      originalPrice: 25,
      image: '🥏',
      description: '智能飞盘，恢复 40 点心情值',
      stock: 9999,
      effect: { target: 'mood', value: 40 },
      tags: ['狗狗', '智能'],
    },
    {
      name: '激光笔',
      subtitle: '猫咪追逐神器，恢复 50 心情',
      type: 'toy',
      categoryId: categoryMap['玩具'].id,
      price: 25,
      originalPrice: 35,
      image: '🔦',
      description: '激光笔，恢复 50 点心情值',
      stock: 800,
      effect: { target: 'mood', value: 50 },
      tags: ['猫咪', '互动', '热销'],
    },
    // 装饰品：定制宠物形象
    {
      name: '小皇冠',
      subtitle: '皇家气质装饰',
      type: 'accessory',
      categoryId: categoryMap['装饰品'].id,
      price: 100,
      image: '👑',
      description: '为宠物戴上皇冠，彰显皇家气质',
      stock: 100,
      customization: { slot: 'head', assetId: 'crown_001' },
      tags: ['通用', '稀有'],
    },
    {
      name: '魔法斗篷',
      subtitle: '神秘魔法师装扮',
      type: 'accessory',
      categoryId: categoryMap['装饰品'].id,
      price: 150,
      image: '🧙',
      description: '魔法斗篷，让宠物拥有神秘气质',
      stock: 50,
      customization: { slot: 'body', assetId: 'cape_001' },
      tags: ['通用', '史诗'],
    },
  ];

  for (const prod of products) {
    await Product.findOrCreate({
      where: { name: prod.name },
      defaults: prod,
    });
  }

  console.log('✅ Shop seed completed: 3 categories, ' + products.length + ' products');
}

module.exports = { initShopSeed };
