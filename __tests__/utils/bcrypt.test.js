const bcrypt = require('bcrypt');
const bcryptUtils = require('../../src/utils/bcrypt');

jest.mock('bcrypt');

describe('Bcrypt Utils', () => {
  const password = 'mySecurePassword123';
  const hashedPassword = '$2b$10$hashedpasswordstring';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('SALT_ROUNDS', () => {
    it('is set to 12', () => {
      expect(bcryptUtils.SALT_ROUNDS).toBe(12);
    });
  });

  describe('hashPassword', () => {
    it('hashes password with correct salt rounds', async () => {
      bcrypt.hash.mockResolvedValue(hashedPassword);

      const result = await bcryptUtils.hashPassword(password);

      expect(bcrypt.hash).toHaveBeenCalledWith(password, 12);
      expect(result).toBe(hashedPassword);
    });
  });

  describe('comparePassword', () => {
    it('compares password with hash', async () => {
      bcrypt.compare.mockResolvedValue(true);

      const result = await bcryptUtils.comparePassword(password, hashedPassword);

      expect(bcrypt.compare).toHaveBeenCalledWith(password, hashedPassword);
      expect(result).toBe(true);
    });

    it('returns false when password does not match', async () => {
      bcrypt.compare.mockResolvedValue(false);

      const result = await bcryptUtils.comparePassword('wrongpassword', hashedPassword);

      expect(result).toBe(false);
    });
  });
});
