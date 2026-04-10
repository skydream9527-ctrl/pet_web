const { createTransporter } = require('../config/email');
const config = require('../config');

let transporter;

function sendPasswordResetEmail(email, resetToken) {
  if (!transporter) {
    transporter = createTransporter();
  }

  const resetLink = `${config.frontendUrl}/reset-password?token=${resetToken}`;

  const mailOptions = {
    from: process.env.EMAIL_USER || 'noreply@petshop.com',
    to: email,
    subject: '密码重置 - 宠物优品',
    html: `
      <h1>密码重置</h1>
      <p>请点击以下链接重置您的密码：</p>
      <a href="${resetLink}">${resetLink}</a>
      <p>此链接将在1小时后过期。</p>
      <p>如果您没有请求重置密码，请忽略此邮件。</p>
    `,
  };

  return transporter.sendMail(mailOptions);
}

module.exports = { sendPasswordResetEmail };
