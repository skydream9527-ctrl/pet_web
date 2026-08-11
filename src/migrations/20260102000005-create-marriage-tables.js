'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('marriages', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      proposer_pet_id: { type: Sequelize.INTEGER, allowNull: false },
      target_pet_id: { type: Sequelize.INTEGER, allowNull: false },
      ring_id: { type: Sequelize.INTEGER, allowNull: true },
      ring_name: { type: Sequelize.STRING(50), allowNull: true },
      love_value: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false },
      status: { type: Sequelize.ENUM('proposing', 'married', 'divorced', 'declined'), defaultValue: 'proposing', allowNull: false },
      generation: { type: Sequelize.INTEGER, defaultValue: 1, allowNull: false },
      married_at: { type: Sequelize.DATE, allowNull: true },
      divorced_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('marriages', ['proposer_pet_id']);
    await queryInterface.addIndex('marriages', ['target_pet_id']);
    await queryInterface.addIndex('marriages', ['status']);

    await queryInterface.createTable('pet_eggs', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      parent_id_a: { type: Sequelize.INTEGER, allowNull: false },
      parent_id_b: { type: Sequelize.INTEGER, allowNull: false },
      marriage_id: { type: Sequelize.INTEGER, allowNull: true },
      generation: { type: Sequelize.INTEGER, defaultValue: 1, allowNull: false },
      gender: { type: Sequelize.ENUM('male', 'female'), allowNull: false },
      inherited_attrs: { type: Sequelize.JSON, allowNull: true },
      species_id: { type: Sequelize.INTEGER, allowNull: false },
      hatch_progress: { type: Sequelize.INTEGER, defaultValue: 0, allowNull: false, validate: { min: 0, max: 100 } },
      status: { type: Sequelize.ENUM('incubating', 'hatched', 'abandoned'), defaultValue: 'incubating', allowNull: false },
      hatch_started_at: { type: Sequelize.DATE, allowNull: true },
      hatched_at: { type: Sequelize.DATE, allowNull: true },
      owner_id: { type: Sequelize.INTEGER, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('pet_eggs', ['owner_id']);
    await queryInterface.addIndex('pet_eggs', ['marriage_id']);
    await queryInterface.addIndex('pet_eggs', ['status']);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable('pet_eggs');
    await queryInterface.dropTable('marriages');
  },
};
