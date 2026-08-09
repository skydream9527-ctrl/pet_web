const crypto = require('crypto');
const { User, Role, UserRole } = require('../models');
const { hashPassword } = require('../utils/bcrypt');

async function initAdmin() {
  const adminRole = await Role.findOne({ where: { name: 'admin' } });
  if (!adminRole) {
    throw new Error('Admin role not found. Run initRoles() first.');
  }

  // 优先从环境变量读取；未配置则随机生成并打印一次
  let plainPassword = process.env.ADMIN_INIT_PASSWORD;
  let generatedPassword = false;
  if (!plainPassword) {
    plainPassword = crypto.randomBytes(12).toString('base64').slice(0, 16);
    generatedPassword = true;
  }

  const hashedPassword = await hashPassword(plainPassword);

  const [user, created] = await User.findOrCreate({
    where: { email: 'admin@petshop.com' },
    defaults: {
      email: 'admin@petshop.com',
      password: hashedPassword,
      nickname: '超级管理员',
      status: 1,
      emailVerified: true,
    },
  });

  if (created) {
    await UserRole.findOrCreate({
      where: { userId: user.id, roleId: adminRole.id },
    });
    if (generatedPassword) {
      console.log('========================================');
      console.log('  Admin user created');
      console.log(`  Email: admin@petshop.com`);
      console.log(`  Generated Password: ${plainPassword}`);
      console.log('  PLEASE CHANGE IT IMMEDIATELY AND SAVE SECURELY');
      console.log('  (Set ADMIN_INIT_PASSWORD env to avoid random generation)');
      console.log('========================================');
    } else {
      console.log('Admin user created with password from ADMIN_INIT_PASSWORD');
    }
  } else {
    console.log('Admin user already exists');
  }

  return { user, created };
}

module.exports = initAdmin;
