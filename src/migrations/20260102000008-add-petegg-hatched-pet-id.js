'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('pet_eggs', 'hatched_pet_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      comment: '孵化出的宠物 ID',
    });
    await queryInterface.addIndex('pet_eggs', ['hatched_pet_id']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('pet_eggs', ['hatched_pet_id']);
    await queryInterface.removeColumn('pet_eggs', 'hatched_pet_id');
  },
};
