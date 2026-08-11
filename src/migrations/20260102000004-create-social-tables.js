'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('friendships', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      user_a_id: { type: Sequelize.INTEGER, allowNull: false },
      user_b_id: { type: Sequelize.INTEGER, allowNull: false },
      status: { type: Sequelize.ENUM('pending', 'active', 'blocked', 'declined'), defaultValue: 'pending', allowNull: false },
      intimacy: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false, validate: { min: 0, max: 100 } },
      last_interaction_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('friendships', ['user_a_id', 'user_b_id'], { unique: true });
    await queryInterface.addIndex('friendships', ['status']);

    await queryInterface.createTable('pet_visits', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      visitor_pet_id: { type: Sequelize.INTEGER, allowNull: false },
      host_pet_id: { type: Sequelize.INTEGER, allowNull: false },
      action: { type: Sequelize.ENUM('visit', 'feed', 'play', 'photo'), allowNull: false },
      reward: { type: Sequelize.JSON, allowNull: true },
      visited_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('pet_visits', ['visitor_pet_id']);
    await queryInterface.addIndex('pet_visits', ['host_pet_id']);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable('pet_visits');
    await queryInterface.dropTable('friendships');
  },
};
