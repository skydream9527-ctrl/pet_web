const { User, Role, UserRole } = require('../models');
const { hashPassword } = require('../utils/bcrypt');

async function initAdmin() {
  const adminRole = await Role.findOne({ where: { name: 'admin' } });
  if (!adminRole) {
    throw new Error('Admin role not found. Run initRoles() first.');
  }

  const hashedPassword = await hashPassword('admin123456');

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
    console.log('Admin user created and assigned admin role');
  } else {
    console.log('Admin user already exists');
  }

  return { user, created };
}

module.exports = initAdmin;
