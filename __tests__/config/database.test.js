const { Sequelize } = require('sequelize');
const { connectDB } = require('../../src/config/database');

jest.mock('sequelize');

describe('Database Config', () => {
  describe('connectDB', () => {
    it('is a function', () => {
      expect(typeof connectDB).toBe('function');
    });

    it('creates Sequelize instance with correct config', async () => {
      Sequelize.mockImplementation(() => ({
        authenticate: jest.fn().mockResolvedValue(undefined),
      }));

      await connectDB();

      expect(Sequelize).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.objectContaining({
          host: expect.any(String),
          port: expect.any(Number),
          dialect: 'mysql',
          logging: expect.any(Boolean),
          pool: expect.any(Object),
        })
      );
    });
  });
});