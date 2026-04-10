const nodemailer = require('nodemailer');

let transporter;

const createTransporter = () => {
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER || '',
      pass: process.env.EMAIL_PASS || '',
    },
  });

  return transporter;
};

const verifyConnection = async () => {
  try {
    if (!transporter) {
      createTransporter();
    }
    await transporter.verify();
    return true;
  } catch (error) {
    console.error('Email verification failed:', error.message);
    return false;
  }
};

module.exports = { createTransporter, verifyConnection };