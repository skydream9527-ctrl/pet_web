const mockSendMail = jest.fn().mockResolvedValue({ messageId: 'test-id' });

jest.mock('../../src/config/email', () => ({
  createTransporter: jest.fn(() => ({ sendMail: mockSendMail })),
}));

jest.mock('../../src/config', () => ({
  frontendUrl: 'http://localhost:5173',
}));

describe('Email Service', () => {
  let sendPasswordResetEmail;
  const { createTransporter } = require('../../src/config/email');

  beforeEach(() => {
    jest.clearAllMocks();
    mockSendMail.mockResolvedValue({ messageId: 'test-id' });
    jest.isolateModules(() => {
      sendPasswordResetEmail = require('../../src/services/email.service').sendPasswordResetEmail;
    });
  });

  describe('sendPasswordResetEmail', () => {
    it('sends email with correct reset link', async () => {
      await sendPasswordResetEmail('test@example.com', 'abc123token');

      expect(createTransporter).toHaveBeenCalled();
      expect(mockSendMail).toHaveBeenCalledWith({
        from: expect.any(String),
        to: 'test@example.com',
        subject: '密码重置 - 宠物优品',
        html: expect.stringContaining('http://localhost:5173/reset-password?token=abc123token'),
      });
    });

    it('includes the reset token in the email body', async () => {
      await sendPasswordResetEmail('user@test.com', 'mytoken');

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          html: expect.stringContaining('mytoken'),
        })
      );
    });

    it('reuses transporter on subsequent calls', async () => {
      await sendPasswordResetEmail('first@test.com', 'token1');
      await sendPasswordResetEmail('second@test.com', 'token2');

      expect(createTransporter).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledTimes(2);
    });

    it('returns the result of sendMail', async () => {
      const result = await sendPasswordResetEmail('test@example.com', 'token');

      expect(result).toEqual({ messageId: 'test-id' });
    });

    it('uses correct subject', async () => {
      await sendPasswordResetEmail('test@example.com', 'token');

      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: '密码重置 - 宠物优品',
        })
      );
    });
  });
});
