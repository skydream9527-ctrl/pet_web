/**
 * 统一错误码定义
 * 命名规则：{DOMAIN}_{ACTION}_{RESULT}
 */
module.exports = {
  // 通用成功
  SUCCESS: 0,

  // 通用错误（1xxx）
  UNKNOWN_ERROR: 5001,
  VALIDATION_ERROR: 1001,
  UNAUTHORIZED: 1005,
  TOKEN_EXPIRED: 1006,
  FORBIDDEN: 1003,
  NOT_FOUND: 1004,

  // 用户域（2xxx）
  USER_NOT_FOUND: 2001,
  USER_ALREADY_EXISTS: 2002,
  USER_PASSWORD_INCORRECT: 2003,
  USER_DISABLED: 2004,
  USER_EMAIL_NOT_VERIFIED: 2005,

  // 电商域（7xxx）
  SHOP_COINS_INSUFFICIENT: 7001,
  SHOP_STOCK_INSUFFICIENT: 7002,
  SHOP_PRODUCT_OFFLINE: 7003,
  SHOP_ORDER_NOT_FOUND: 7004,
  SHOP_ORDER_FORBIDDEN: 7005,

  // 宠物养成域（71xx）
  PET_SPECIES_NOT_FOUND: 7101,
  PET_ADOPT_LIMIT_REACHED: 7102,
  PET_SATIETY_TOO_LOW: 7103,
  PET_STAMINA_INSUFFICIENT: 7104,
  PET_LEVEL_INSUFFICIENT: 7105,
  PET_BUSY: 7106,
  PET_NOT_OWNED: 7107,
  PET_TASK_NOT_FOUND: 7108,
  PET_TASK_NOT_COMPLETED: 7109,
  PET_REWARD_ALREADY_CLAIMED: 7110,
  PET_MAIN_REQUIRED: 7111,

  // 任务域（72xx）
  TASK_ASSIGNMENT_NOT_FOUND: 7201,

  // 装扮套装域（73xx）
  COSMETIC_PREVIEW_LIMIT_EXCEEDED: 7304,  // 试穿装扮数量超过 9 件
  COSMETIC_SET_NOT_FOUND: 7305,           // 套装不存在

  // 战斗域（77xx）
  BATTLE_OPPONENT_NOT_FOUND: 7701,
  BATTLE_DIFFICULTY_MISMATCH: 7702,
  BATTLE_DAILY_LIMIT_EXCEEDED: 7703,
  BATTLE_COOLDOWN: 7704,

  // 错误消息映射
  messages: {
    0: '成功',
    5001: '服务器内部错误',
    1001: '参数校验失败',
    1003: '无权访问',
    1004: '资源不存在',
    1005: '未提供认证令牌',
    1006: '认证令牌已过期',
    2001: '用户不存在',
    2002: '用户已存在',
    2003: '密码错误',
    2004: '账号已被禁用',
    2005: '邮箱未验证',
    7001: '金币不足',
    7002: '库存不足',
    7003: '商品不存在或已下架',
    7004: '订单不存在',
    7005: '无权操作此订单',
    7101: '物种不存在',
    7102: '已达领养上限',
    7103: '饱食度过低',
    7104: '体力不足',
    7105: '等级不足',
    7106: '宠物忙碌中',
    7107: '宠物不存在或不属于您',
    7108: '任务不存在',
    7109: '任务尚未完成',
    7110: '奖励已领取',
    7111: '请指定主宠物',
    7201: '任务指派不存在',
    7304: '试穿装扮数量不能超过 9 件',
    7305: '套装不存在',
    7701: '对手不存在或已禁用',
    7702: '对手难度不匹配',
    7703: '今日挑战次数已用完',
    7704: '战斗冷却中',
  },

  getMessage(code) {
    return this.messages[code] || '未知错误';
  },
};
