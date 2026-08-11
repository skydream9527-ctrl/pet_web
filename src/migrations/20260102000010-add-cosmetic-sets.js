'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Cosmetic 表新增 setId / setName
    await queryInterface.addColumn('pet_cosmetics', 'set_id', {
      type: Sequelize.STRING(30),
      allowNull: true,
      comment: '所属套装 ID',
    });
    await queryInterface.addColumn('pet_cosmetics', 'set_name', {
      type: Sequelize.STRING(50),
      allowNull: true,
      comment: '所属套装显示名',
    });
    await queryInterface.addIndex('pet_cosmetics', ['set_id']);

    // 创建 CosmeticSet 表
    await queryInterface.createTable('pet_cosmetic_sets', {
      id: {
        type: Sequelize.STRING(30),
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      rarity: {
        type: Sequelize.ENUM('common', 'rare', 'epic', 'legendary'),
        allowNull: false,
      },
      slots: {
        type: Sequelize.JSON,
        allowNull: false,
      },
      tiers: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: {},
      },
      description: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      status: {
        type: Sequelize.INTEGER,
        defaultValue: 1,
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('pet_cosmetic_sets');
    await queryInterface.removeIndex('pet_cosmetics', ['set_id']);
    await queryInterface.removeColumn('pet_cosmetics', 'set_name');
    await queryInterface.removeColumn('pet_cosmetics', 'set_id');
  },
};
