const jwt = require('jsonwebtoken');
const jwtUtils = require('../../src/utils/jwt');
const config = require('../../src/config');

jest.mock('jsonwebtoken');

describe('JWT Utils', () => {
  const mockPayload = { userId: 1, role: 'user' };
  const mockToken = 'mock.jwt.token';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateAccessToken', () => {
    it('signs payload with access token expiration', () => {
      jwt.sign.mockReturnValue(mockToken);

      const token = jwtUtils.generateAccessToken(mockPayload);

      expect(jwt.sign).toHaveBeenCalledWith(mockPayload, config.jwt.secret, {
        expiresIn: config.jwt.accessExpiresIn,
      });
      expect(token).toBe(mockToken);
    });
  });

  describe('generateRefreshToken', () => {
    it('signs payload with refresh token expiration', () => {
      jwt.sign.mockReturnValue(mockToken);

      const token = jwtUtils.generateRefreshToken(mockPayload);

      expect(jwt.sign).toHaveBeenCalledWith(mockPayload, config.jwt.secret, {
        expiresIn: config.jwt.refreshExpiresIn,
      });
      expect(token).toBe(mockToken);
    });
  });

  describe('verifyToken', () => {
    it('verifies and decodes token', () => {
      jwt.verify.mockReturnValue(mockPayload);

      const result = jwtUtils.verifyToken(mockToken);

      expect(jwt.verify).toHaveBeenCalledWith(mockToken, config.jwt.secret);
      expect(result).toBe(mockPayload);
    });
  });

  describe('decodeToken', () => {
    it('decodes token without verification', () => {
      jwt.decode.mockReturnValue(mockPayload);

      const result = jwtUtils.decodeToken(mockToken);

      expect(jwt.decode).toHaveBeenCalledWith(mockToken);
      expect(result).toBe(mockPayload);
    });
  });
});
