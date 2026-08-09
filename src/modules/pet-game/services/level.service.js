// 升级所需经验：level N -> N+1 需要 100 * 2^(N-1) 经验
function expRequiredForLevel(level) {
  if (level < 1) return 0;
  return 100 * Math.pow(2, level - 1);
}

// 总经验到等级
function totalExpToLevel(totalExp) {
  let level = 1;
  let remaining = totalExp;
  while (remaining >= expRequiredForLevel(level)) {
    remaining -= expRequiredForLevel(level);
    level += 1;
    if (level > 100) break; // 上限
  }
  return { level, currentLevelExp: remaining, nextLevelExp: expRequiredForLevel(level) };
}

// 增加经验并处理升级
async function addExp(pet, expGain) {
  // 计算新的总经验（当前等级内经验 + 历史）
  let totalExp = 0;
  for (let lv = 1; lv < pet.level; lv++) {
    totalExp += expRequiredForLevel(lv);
  }
  totalExp += pet.exp + expGain;

  const { level, currentLevelExp, nextLevelExp } = totalExpToLevel(totalExp);
  const leveledUp = level > pet.level;

  await pet.update({
    level,
    exp: currentLevelExp,
  });

  return { leveledUp, newLevel: level, nextLevelExp };
}

module.exports = { expRequiredForLevel, totalExpToLevel, addExp };
