'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. pet_species
    await queryInterface.createTable('pet_species', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(50), allowNull: false },
      emoji: { type: Sequelize.STRING(10), allowNull: false },
      category: {
        type: Sequelize.ENUM('cat', 'dog', 'bird', 'rabbit', 'fantasy'),
        allowNull: false,
      },
      rarity: {
        type: Sequelize.ENUM('common', 'rare', 'epic', 'legendary'),
        defaultValue: 'common',
      },
      description: { type: Sequelize.STRING(500), allowNull: true },
      base_stats: { type: Sequelize.JSON, allowNull: false },
      available_colors: { type: Sequelize.JSON, allowNull: true },
      available_slots: { type: Sequelize.JSON, allowNull: true },
      adopt_cost: { type: Sequelize.DECIMAL(10, 2), defaultValue: 0 },
      status: { type: Sequelize.TINYINT, defaultValue: 1 },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
    });

    // 2. pets
    await queryInterface.createTable('pets', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: { type: Sequelize.INTEGER, allowNull: false },
      species_id: { type: Sequelize.INTEGER, allowNull: false },
      name: { type: Sequelize.STRING(50), allowNull: false },
      appearance: { type: Sequelize.JSON, allowNull: false },
      level: { type: Sequelize.INTEGER, defaultValue: 1 },
      exp: { type: Sequelize.INTEGER, defaultValue: 0 },
      coins: { type: Sequelize.INTEGER, defaultValue: 100 },
      satiety: { type: Sequelize.INTEGER, defaultValue: 80 },
      mood: { type: Sequelize.INTEGER, defaultValue: 80 },
      stamina: { type: Sequelize.INTEGER, defaultValue: 100 },
      last_fed_at: { type: Sequelize.DATE, allowNull: true },
      last_played_at: { type: Sequelize.DATE, allowNull: true },
      last_task_at: { type: Sequelize.DATE, allowNull: true },
      status: {
        type: Sequelize.ENUM('idle', 'busy', 'sleeping'),
        defaultValue: 'idle',
      },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
    });

    // 3. pet_tasks
    await queryInterface.createTable('pet_tasks', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(100), allowNull: false },
      description: { type: Sequelize.STRING(500), allowNull: true },
      category: {
        type: Sequelize.ENUM('errand', 'performance', 'training', 'adventure'),
        allowNull: false,
      },
      duration: { type: Sequelize.INTEGER, allowNull: false },
      stamina_cost: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 10 },
      min_satiety: { type: Sequelize.INTEGER, defaultValue: 20 },
      coin_reward: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      exp_reward: { type: Sequelize.INTEGER, defaultValue: 5 },
      required_level: { type: Sequelize.INTEGER, defaultValue: 1 },
      difficulty: {
        type: Sequelize.ENUM('easy', 'normal', 'hard'),
        defaultValue: 'easy',
      },
      status: { type: Sequelize.TINYINT, defaultValue: 1 },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
    });

    // 4. pet_task_assignments
    await queryInterface.createTable('pet_task_assignments', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      pet_id: { type: Sequelize.INTEGER, allowNull: false },
      task_id: { type: Sequelize.INTEGER, allowNull: false },
      status: {
        type: Sequelize.ENUM('in_progress', 'completed', 'failed', 'cancelled'),
        allowNull: false,
        defaultValue: 'in_progress',
      },
      started_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      completes_at: { type: Sequelize.DATE, allowNull: false },
      reward_claimed: { type: Sequelize.BOOLEAN, defaultValue: false },
      task_snapshot: { type: Sequelize.JSON, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('pet_task_assignments');
    await queryInterface.dropTable('pet_tasks');
    await queryInterface.dropTable('pets');
    await queryInterface.dropTable('pet_species');
  },
};
