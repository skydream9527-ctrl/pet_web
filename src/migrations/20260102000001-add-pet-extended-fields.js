'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('pets', 'cleanliness', {
      type: Sequelize.FLOAT,
      defaultValue: 80,
      allowNull: false,
    });
    await queryInterface.addColumn('pets', 'health', {
      type: Sequelize.INTEGER,
      defaultValue: 5,
      allowNull: false,
    });
    await queryInterface.addColumn('pets', 'totalExp', {
      type: Sequelize.INTEGER,
      defaultValue: 0,
      allowNull: false,
    });
    await queryInterface.addColumn('pets', 'generation', {
      type: Sequelize.INTEGER,
      defaultValue: 1,
      allowNull: false,
    });
    await queryInterface.addColumn('pets', 'gender', {
      type: Sequelize.ENUM('male', 'female'),
      allowNull: true,
    });

    // PetSpecies 增加 stages 字段
    await queryInterface.addColumn('pet_species', 'stages', {
      type: Sequelize.JSON,
      defaultValue: {
        egg: '🥚',
        juvenile: '🐣',
        youth: '🐥',
        adult: '🐧',
        mature: '🐧✨',
      },
    });
  },
  down: async (queryInterface) => {
    await queryInterface.removeColumn('pets', 'cleanliness');
    await queryInterface.removeColumn('pets', 'health');
    await queryInterface.removeColumn('pets', 'totalExp');
    await queryInterface.removeColumn('pets', 'generation');
    await queryInterface.removeColumn('pets', 'gender');
    await queryInterface.removeColumn('pet_species', 'stages');
  },
};
