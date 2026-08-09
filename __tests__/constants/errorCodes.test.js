const errorCodes = require('../../src/constants/errorCodes');

describe('ErrorCodes', () => {
  it('should have SUCCESS=0', () => {
    expect(errorCodes.SUCCESS).toBe(0);
  });

  it('should have shop domain codes in 7xxx range', () => {
    expect(errorCodes.SHOP_COINS_INSUFFICIENT).toBe(7001);
    expect(errorCodes.SHOP_STOCK_INSUFFICIENT).toBe(7002);
  });

  it('should have pet domain codes in 71xx range', () => {
    expect(errorCodes.PET_SPECIES_NOT_FOUND).toBe(7101);
    expect(errorCodes.PET_ADOPT_LIMIT_REACHED).toBe(7102);
  });

  it('should return message for known code', () => {
    expect(errorCodes.getMessage(7001)).toBe('金币不足');
    expect(errorCodes.getMessage(7107)).toBe('宠物不存在或不属于您');
  });

  it('should return default message for unknown code', () => {
    expect(errorCodes.getMessage(9999)).toBe('未知错误');
  });

  it('should cover all defined codes with messages', () => {
    const codeKeys = Object.keys(errorCodes).filter((k) => typeof errorCodes[k] === 'number');
    codeKeys.forEach((key) => {
      const code = errorCodes[key];
      if (code !== 0) {
        expect(errorCodes.messages[code]).toBeDefined();
      }
    });
  });
});
