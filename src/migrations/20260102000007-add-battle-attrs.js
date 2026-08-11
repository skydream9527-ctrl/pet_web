'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Pet 表增加战力字段
    await queryInterface.addColumn('pets', 'force', {
      type: Sequelize.INTEGER,
      defaultValue: 5,
      allowNull: false,
      comment: '武力（基础 5）',
    });
    await queryInterface.addColumn('pets', 'intelligence', {
      type: Sequelize.INTEGER,
      defaultValue: 5,
      allowNull: false,
      comment: '智力（基础 5）',
    });
    await queryInterface.addColumn('pets', 'charm', {
      type: Sequelize.INTEGER,
      defaultValue: 5,
      allowNull: false,
      comment: '魅力（基础 5）',
    });
    await queryInterface.addColumn('pets', 'battle_stats', {
      type: Sequelize.JSON,
      defaultValue: { win: 0, lose: 0, draw: 0, streak: 0, bestStreak: 0 },
      comment: '对战记录',
    });
    await queryInterface.addColumn('pets', 'origin_egg_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      comment: '出生蛋 ID',
    });
    await queryInterface.addIndex('pets', ['origin_egg_id']);

    // 创建 VirtualOpponent 表
    await queryInterface.createTable('virtual_opponents', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      avatar: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      difficulty: {
        type: Sequelize.ENUM('easy', 'normal', 'hard', 'elite', 'boss'),
        allowNull: false,
      },
      power_level: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      attrs: {
        type: Sequelize.JSON,
        allowNull: false,
      },
      reward_coins: {
        type: Sequelize.INTEGER,
        defaultValue: 20,
        allowNull: false,
      },
      reward_exp: {
        type: Sequelize.INTEGER,
        defaultValue: 10,
        allowNull: false,
      },
      reward_attr_bonus: {
        type: Sequelize.JSON,
        defaultValue: {},
      },
      win_rate_bonus: {
        type: Sequelize.FLOAT,
        defaultValue: 0.1,
        allowNull: false,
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

    // 创建 BattleRecord 表
    await queryInterface.createTable('battle_records', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      pet_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      opponent_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      result: {
        type: Sequelize.ENUM('win', 'lose', 'draw'),
        allowNull: false,
      },
      pet_power: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      opp_power: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      win_rate: {
        type: Sequelize.FLOAT,
        allowNull: true,
      },
      coins_earned: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      exp_earned: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      attr_gained: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      streak_after: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      fought_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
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
    await queryInterface.addIndex('battle_records', ['user_id']);
    await queryInterface.addIndex('battle_records', ['pet_id']);
    await queryInterface.addIndex('battle_records', ['opponent_id']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('battle_records');
    await queryInterface.dropTable('virtual_opponents');
    await queryInterface.removeIndex('pets', ['origin_egg_id']);
    await queryInterface.removeColumn('pets', 'origin_egg_id');
    await queryInterface.removeColumn('pets', 'battle_stats');
    await queryInterface.removeColumn('pets', 'charm');
    await queryInterface.removeColumn('pets', 'intelligence');
    await queryInterface.removeColumn('pets', 'force');
  },
};
