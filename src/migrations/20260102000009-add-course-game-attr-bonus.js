'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Course 表：attr_bonus 已存在为 INTEGER，需改为 JSON
    const courseTableExists = await queryInterface.tableExists('pet_courses');
    if (courseTableExists) {
      const courseDesc = await queryInterface.describeTable('pet_courses');
      if (!courseDesc.attr_bonus) {
        // 字段不存在则新增
        await queryInterface.addColumn('pet_courses', 'attr_bonus', {
          type: Sequelize.JSON,
          allowNull: true,
          defaultValue: {},
          comment: '毕业战力加成 { force, intelligence, charm }',
        });
      } else if (courseDesc.attr_bonus.type === 'INT' || courseDesc.attr_bonus.type.indexOf('INT') === 0) {
        // 字段存在但是 INTEGER 类型，需改为 JSON
        await queryInterface.changeColumn('pet_courses', 'attr_bonus', {
          type: Sequelize.JSON,
          allowNull: true,
          defaultValue: {},
          comment: '毕业战力加成 { force, intelligence, charm }',
        });
      }
    }

    // MiniGame 表：attr_bonus 应为 JSON
    const gameTableExists = await queryInterface.tableExists('pet_minigames');
    if (gameTableExists) {
      const gameDesc = await queryInterface.describeTable('pet_minigames');
      if (!gameDesc.attr_bonus) {
        await queryInterface.addColumn('pet_minigames', 'attr_bonus', {
          type: Sequelize.JSON,
          allowNull: true,
          defaultValue: {},
          comment: '胜利战力加成 { force, intelligence, charm }',
        });
      }
    }
  },

  async down(queryInterface, Sequelize) {
    // 回滚：将 pet_courses.attr_bonus 改回 INTEGER（默认 1）
    const courseTableExists = await queryInterface.tableExists('pet_courses');
    if (courseTableExists) {
      const courseDesc = await queryInterface.describeTable('pet_courses');
      if (courseDesc.attr_bonus) {
        await queryInterface.changeColumn('pet_courses', 'attr_bonus', {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 1,
          comment: '每节属性加成',
        });
      }
    }
    // pet_minigames.attr_bonus 保留 JSON 类型（与原始 migration 一致）
  },
};
