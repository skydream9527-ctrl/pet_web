/**
 * 单属性上限公式：10 + level * 5
 * L1=15 / L5=35 / L10=60 / L15=85 / L20=110
 */
function getAttrCap(level) {
  return 10 + (level || 1) * 5;
}

/**
 * 应用属性增长，不超过等级上限
 */
function clampAttr(currentValue, gained, level) {
  const cap = getAttrCap(level);
  return Math.min((currentValue || 0) + (gained || 0), cap);
}

module.exports = { getAttrCap, clampAttr };
