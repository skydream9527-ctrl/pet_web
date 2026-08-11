'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('pet_minigames', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(50), allowNull: false },
      emoji: { type: Sequelize.STRING(10), defaultValue: '🎮' },
      description: { type: Sequelize.STRING(200), allowNull: true },
      type: { type: Sequelize.ENUM('race', 'puzzle', 'action', 'arcade', 'battle'), allowNull: false },
      attr_bonus: { type: Sequelize.JSON, allowNull: true },
      stamina_cost: { type: Sequelize.INTEGER, defaultValue: 5, allowNull: false },
      satiety_cost: { type: Sequelize.INTEGER, defaultValue: 5, allowNull: false },
      cleanliness_cost: { type: Sequelize.INTEGER, defaultValue: 5, allowNull: false },
      daily_free_limit: { type: Sequelize.INTEGER, defaultValue: 10, allowNull: false },
      reward_coins_min: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false },
      reward_coins_max: { type: Sequelize.INTEGER, defaultValue: 15, allowNull: false },
      reward_exp_min: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false },
      reward_exp_max: { type: Sequelize.INTEGER, defaultValue: 5, allowNull: false },
      require_level: { type: Sequelize.INTEGER, defaultValue: 1, allowNull: false },
      status: { type: Sequelize.INTEGER, defaultValue: 1, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.createTable('pet_game_records', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: { type: Sequelize.INTEGER, allowNull: false },
      pet_id: { type: Sequelize.INTEGER, allowNull: false },
      game_id: { type: Sequelize.INTEGER, allowNull: false },
      score: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false },
      result: { type: Sequelize.ENUM('win', 'lose', 'draw'), allowNull: false },
      coins_earned: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false },
      exp_earned: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false },
      attr_gained: { type: Sequelize.JSON, allowNull: true },
      played_at: { type: Sequelize.DATE, allowNull: false },
      is_free_play: { type: Sequelize.BOOLEAN, defaultValue: true, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('pet_game_records', ['user_id']);
    await queryInterface.addIndex('pet_game_records', ['pet_id']);
    await queryInterface.addIndex('pet_game_records', ['game_id']);
    await queryInterface.addIndex('pet_game_records', ['played_at']);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable('pet_game_records');
    await queryInterface.dropTable('pet_minigames');
  },
};
