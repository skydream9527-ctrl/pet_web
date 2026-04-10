const redis = require('redis');
const { connectRedis } = require('../../src/config/redis');

jest.mock('redis');

describe('Redis Config', () => {
  describe('connectRedis', () => {
    const mockClient = {
      connect: jest.fn().mockResolvedValue(undefined),
      on: jest.fn(),
    };

    beforeEach(() => {
      jest.clearAllMocks();
      redis.createClient.mockReturnValue(mockClient);
    });

    it('is a function', () => {
      expect(typeof connectRedis).toBe('function');
    });

    it('creates Redis client with correct URL', async () => {
      await connectRedis();

      expect(redis.createClient).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.any(String),
        })
      );
    });

    it('connects the client', async () => {
      await connectRedis();

      expect(mockClient.connect).toHaveBeenCalled();
    });
  });
});