const { PetSpecies, Task } = require('../models');

async function initPetGameSeed() {
  // 宠物物种
  const species = [
    {
      name: '橘猫',
      emoji: '🐱',
      category: 'cat',
      rarity: 'common',
      description: '十只橘猫九只胖，可爱亲人',
      baseStats: { maxSatiety: 120, maxMood: 120, maxStamina: 80, maxCleanliness: 100 },
      stages: { egg: '🥚', juvenile: '🐣', youth: '🐥', adult: '🐧', mature: '🐧✨' },
      availableColors: ['#FFA500', '#FFE4B5', '#FFDAB9'],
      availableSlots: ['head', 'body'],
      adoptCost: 0,
    },
    {
      name: '柴犬',
      emoji: '🐶',
      category: 'dog',
      rarity: 'common',
      description: '忠诚可爱的柴犬',
      baseStats: { maxSatiety: 120, maxMood: 100, maxStamina: 120, maxCleanliness: 100 },
      stages: { egg: '🥚', juvenile: '🐣', youth: '🐥', adult: '🐧', mature: '🐧✨' },
      availableColors: ['#D2691E', '#F4A460', '#DEB887'],
      availableSlots: ['head', 'body'],
      adoptCost: 0,
    },
    {
      name: '布偶猫',
      emoji: '🐾',
      category: 'cat',
      rarity: 'rare',
      description: '温柔优雅的布偶猫',
      baseStats: { maxSatiety: 120, maxMood: 120, maxStamina: 80, maxCleanliness: 100 },
      stages: { egg: '🥚', juvenile: '🐣', youth: '🐥', adult: '🐧', mature: '🐧✨' },
      availableColors: ['#FFFFFF', '#E6E6FA'],
      availableSlots: ['head', 'body', 'accessory'],
      adoptCost: 50,
    },
    {
      name: '哈士奇',
      emoji: '🐺',
      category: 'dog',
      rarity: 'rare',
      description: '精力旺盛的哈士奇',
      baseStats: { maxSatiety: 120, maxMood: 100, maxStamina: 120, maxCleanliness: 100 },
      stages: { egg: '🥚', juvenile: '🐣', youth: '🐥', adult: '🐧', mature: '🐧✨' },
      availableColors: ['#808080', '#000000', '#C0C0C0'],
      availableSlots: ['head', 'body'],
      adoptCost: 50,
    },
    {
      name: '神秘独角兽',
      emoji: '🦄',
      category: 'fantasy',
      rarity: 'legendary',
      description: '传说中的神秘生物',
      baseStats: { maxSatiety: 150, maxMood: 150, maxStamina: 150, maxCleanliness: 150 },
      stages: { egg: '🥚', juvenile: '🐣', youth: '🐥', adult: '🐧', mature: '🐧✨' },
      availableColors: ['#FF69B4', '#9370DB', '#00CED1'],
      availableSlots: ['head', 'body', 'accessory'],
      adoptCost: 500,
    },
  ];

  for (const sp of species) {
    await PetSpecies.findOrCreate({
      where: { name: sp.name },
      defaults: sp,
    });
  }

  // 任务
  const tasks = [
    {
      name: '送信',
      description: '帮邻居送一封信',
      category: 'errand',
      duration: 60,
      staminaCost: 5,
      minSatiety: 30,
      coinReward: 10,
      expReward: 5,
      requiredLevel: 1,
      difficulty: 'easy',
    },
    {
      name: '公园表演',
      description: '在公园为路人表演节目',
      category: 'performance',
      duration: 180,
      staminaCost: 15,
      minSatiety: 50,
      coinReward: 30,
      expReward: 15,
      requiredLevel: 2,
      difficulty: 'normal',
    },
    {
      name: '敏捷训练',
      description: '参加敏捷训练课程',
      category: 'training',
      duration: 300,
      staminaCost: 25,
      minSatiety: 60,
      coinReward: 50,
      expReward: 25,
      requiredLevel: 3,
      difficulty: 'hard',
    },
    {
      name: '森林探险',
      description: '前往神秘森林探险',
      category: 'adventure',
      duration: 600,
      staminaCost: 40,
      minSatiety: 80,
      coinReward: 100,
      expReward: 50,
      requiredLevel: 5,
      difficulty: 'hard',
    },
  ];

  for (const task of tasks) {
    await Task.findOrCreate({
      where: { name: task.name },
      defaults: task,
    });
  }

  console.log('✅ Pet game seed completed: ' + species.length + ' species, ' + tasks.length + ' tasks');
}

module.exports = { initPetGameSeed, initCosmeticSetSeed: require('./cosmetic-sets').initCosmeticSetSeed };
