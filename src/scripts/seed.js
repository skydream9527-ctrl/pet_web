require('dotenv').config();
const { connectDB, sequelize } = require('../config/database');
const initRoles = require('../seeders/01-init-roles');
const initPermissions = require('../seeders/02-init-permissions');
const initAdmin = require('../seeders/03-init-admin');
const initRolePermissions = require('../seeders/04-init-role-permissions');
const { initShopSeed } = require('../modules/shop/seeders');
const { initPetGameSeed, initCosmeticSetSeed } = require('../modules/pet-game/seeders');
const { initCourseJobSeed } = require('../modules/pet-game/seeders/courses');
const { initCosmeticSeed } = require('../modules/pet-game/seeders/cosmetics');
const { initGameSeed } = require('../modules/pet-game/seeders/games');

async function seed() {
  try {
    await connectDB();
    await sequelize.sync({ alter: true });

    console.log('Starting database seeding...');

    await initRoles();
    console.log('\u2713 Roles seeded');

    await initPermissions();
    console.log('\u2713 Permissions seeded');

    await initAdmin();
    console.log('\u2713 Admin user seeded');

    await initRolePermissions();
    console.log('\u2713 Role-permission assignments seeded');

    await initShopSeed();
    console.log('\u2713 Shop seeded');

    await initPetGameSeed();
    console.log('\u2713 Pet game seeded');

    await initCourseJobSeed();
    console.log('\u2713 Course/Job seeded');

    await initCosmeticSetSeed();
    console.log('\u2713 Cosmetic sets seeded');

    await initCosmeticSeed();
    console.log('\u2713 Cosmetics seeded');

    await initGameSeed();
    console.log('\u2713 Games seeded');

    console.log('\u{1F389} Database seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Database seeding failed:', error.message);
    process.exit(1);
  }
}

seed();
