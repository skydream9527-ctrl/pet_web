const path = require('path');

jest.mock('fs', () => {
  const actualFs = jest.requireActual('fs');
  return {
    ...actualFs,
    existsSync: jest.fn(),
    mkdirSync: jest.fn(),
    createWriteStream: jest.fn(),
  };
});

jest.mock('morgan', () => jest.fn(() => 'morgan-middleware'));

describe('Logger Utils', () => {
  const logsDir = path.join(__dirname, '../../logs');
  let fs;
  let morgan;
  let loggerUtils;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
    fs = require('fs');
    morgan = require('morgan');
    fs.existsSync.mockReturnValue(false);
    fs.createWriteStream.mockReturnValue({});

    loggerUtils = require('../../src/utils/logger');
  });

  describe('logger', () => {
    it('creates logs directory if not exists', () => {
      expect(fs.existsSync).toHaveBeenCalledWith(logsDir);
      expect(fs.mkdirSync).toHaveBeenCalledWith(logsDir, { recursive: true });
    });

    it('creates access log write stream', () => {
      const today = new Date().toISOString().slice(0, 10);
      expect(fs.createWriteStream).toHaveBeenCalledWith(
        path.join(logsDir, `access-${today}.log`),
        { flags: 'a' }
      );
    });

    it('exports morgan middleware', () => {
      expect(morgan).toHaveBeenCalledWith('combined', { stream: expect.any(Object) });
      expect(loggerUtils.logger).toBe('morgan-middleware');
    });

    it('does not create directory if already exists', () => {
      jest.resetModules();
      fs.existsSync.mockReturnValue(true);
      fs.mkdirSync.mockClear();
      fs.createWriteStream.mockReturnValue({});
      morgan.mockClear();

      const logger = require('../../src/utils/logger');

      expect(fs.mkdirSync).not.toHaveBeenCalled();
      expect(logger.logger).toBeDefined();
    });
  });

  describe('logInfo', () => {
    it('logs info message to console', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      loggerUtils.logInfo('Test info message');

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[INFO]')
      );
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Test info message')
      );

      consoleSpy.mockRestore();
    });
  });

  describe('logError', () => {
    it('logs error message to console', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      loggerUtils.logError('Test error message');

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[ERROR]')
      );
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Test error message')
      );

      consoleSpy.mockRestore();
    });
  });
});
