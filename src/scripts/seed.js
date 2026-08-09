require('dotenv').config();
const { connectDB, sequelize } = require('../config/database');
const initRoles = require('../seeders/01-init-roles');
const initPermissions = require('../seeders/02-init-permissions');
const initAdmin = require('../seeders/03-init-admin');
const initRolePermissions = require('../seeders/04-init-role-permissions');
const { initShopSeed } = require('../modules/shop/seeders');
const { initPetGameSeed } = require('../modules/pet-game/seeders');

async function seed() {
  try {
    await connectDB();
    await sequelize.sync({ alter: true });

    console.log('Starting database seeding...');

    await initRoles();
    console.log('✓ Roles seeded');

    await initPermissions();
    console.log('✓ Permissions seeded');

    await initAdmin();
    console.log('✓ Admin user seeded');

    await initRolePermissions();
    console.log('✓ Role-permission assignments seeded');

    await initShopSeed();
    console.log('✓ Shop seeded');

    await initPetGameSeed();
    console.log('✓ Pet game seeded');

    console.log('🎉 Database seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Database seeding failed:', error.message);
    process.exit(1);
  }
}

seed();
