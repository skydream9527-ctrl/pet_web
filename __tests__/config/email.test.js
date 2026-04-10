jest.mock('nodemailer');

describe('Email Config', () => {
  describe('createTransporter', () => {
    let createTransporter;
    let nodemailer;

    beforeEach(() => {
      jest.resetModules();
      nodemailer = require('nodemailer');
      const emailModule = require('../../src/config/email');
      createTransporter = emailModule.createTransporter;
    });

    it('is a function', () => {
      expect(typeof createTransporter).toBe('function');
    });

    it('creates nodemailer transport with SMTP config', () => {
      const mockTransporter = { verify: jest.fn() };
      nodemailer.createTransport.mockReturnValue(mockTransporter);

      const transporter = createTransporter();

      expect(nodemailer.createTransport).toHaveBeenCalledWith(
        expect.objectContaining({
          host: expect.any(String),
          port: expect.any(Number),
          secure: expect.any(Boolean),
          auth: expect.objectContaining({
            user: expect.any(String),
            pass: expect.any(String),
          }),
        })
      );
      expect(transporter).toBe(mockTransporter);
    });
  });

  describe('verifyConnection', () => {
    let verifyConnection;
    let nodemailer;

    beforeEach(() => {
      jest.resetModules();
      nodemailer = require('nodemailer');
      const emailModule = require('../../src/config/email');
      verifyConnection = emailModule.verifyConnection;
    });

    it('is a function', () => {
      expect(typeof verifyConnection).toBe('function');
    });

    it('verifies transporter connection successfully', async () => {
      const mockTransporter = {
        verify: jest.fn().mockResolvedValue(true),
      };
      nodemailer.createTransport.mockReturnValue(mockTransporter);

      await expect(verifyConnection()).resolves.toBe(true);
      expect(mockTransporter.verify).toHaveBeenCalled();
    });

    it('returns false on verification failure', async () => {
      const mockTransporter = {
        verify: jest.fn().mockRejectedValue(new Error('Connection failed')),
      };
      nodemailer.createTransport.mockReturnValue(mockTransporter);

      await expect(verifyConnection()).resolves.toBe(false);
    });
  });
});