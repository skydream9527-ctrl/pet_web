const config = require('../../src/config/index');

describe('Config Module', () => {
  describe('exports', () => {
    it('exports env object', () => {
      expect(config.env).toBeDefined();
      expect(typeof config.env).toBe('string');
    });

    it('exports port', () => {
      expect(config.port).toBeDefined();
      expect(typeof config.port).toBe('number');
    });

    it('exports jwt object', () => {
      expect(config.jwt).toBeDefined();
      expect(typeof config.jwt).toBe('object');
      expect(config.jwt.secret).toBeDefined();
      expect(typeof config.jwt.expiresIn).toBe('string');
    });

    it('exports frontendUrl', () => {
      expect(config.frontendUrl).toBeDefined();
      expect(typeof config.frontendUrl).toBe('string');
    });
  });

  describe('default values', () => {
    let originalEnv;

    beforeEach(() => {
      originalEnv = process.env.NODE_ENV;
      delete process.env.NODE_ENV;
      jest.resetModules();
    });

    afterEach(() => {
      process.env.NODE_ENV = originalEnv;
    });

    it('defaults port to 3000', () => {
      delete process.env.PORT;
      jest.resetModules();
      const config = require('../../src/config/index');
      expect(config.port).toBe(3000);
    });

    it('defaults env to development', () => {
      const config = require('../../src/config/index');
      expect(config.env).toBe('development');
    });
  });
});