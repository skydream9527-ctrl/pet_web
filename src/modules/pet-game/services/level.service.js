// 总经验公式：level N 需要的总经验
function totalExpRequiredForLevel(level) {
  if (level <= 1) return 0;
  let total = 0;
  for (let i = 1; i < level; i++) {
    total += 100 * Math.pow(2, i - 1);
  }
  return total;
}

// 当前等级需要的经验（单级）
function expRequiredForLevel(level) {
  if (level <= 1) return 0;
  return 100 * Math.pow(2, level - 2);
}

// 根据总经验计算等级和当前级经验
function totalExpToLevel(totalExp) {
  let level = 1;
  while (totalExpRequiredForLevel(level + 1) <= totalExp) {
    level++;
  }
  const currentLevelExp = totalExp - totalExpRequiredForLevel(level);
  const nextLevelExp = expRequiredForLevel(level + 1);
  return { level, currentLevelExp, nextLevelExp };
}

// 增加经验并处理升级（支持事务参数）
async function addExp(pet, expGain, transaction = null) {
  const newTotalExp = (pet.totalExp || 0) + expGain;
  const { level: newLevel } = totalExpToLevel(newTotalExp);
  const { currentLevelExp } = totalExpToLevel(newTotalExp);
  const leveledUp = newLevel > pet.level;
  const oldLevel = pet.level;

  const updateOptions = transaction ? { transaction } : {};
  await pet.update(
    {
      level: newLevel,
      exp: currentLevelExp,
      totalExp: newTotalExp,
    },
    updateOptions
  );

  return { leveledUp, newLevel, oldLevel, totalExp: newTotalExp };
}

module.exports = {
  expRequiredForLevel,
  totalExpRequiredForLevel,
  totalExpToLevel,
  addExp,
};
