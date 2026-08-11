"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // pet_cosmetics
    await queryInterface.createTable("pet_cosmetics", {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(50), allowNull: false },
      slot: {
        type: Sequelize.ENUM("head", "face", "neck", "body", "feet", "back", "handL", "handR", "background"),
        allowNull: false,
      },
      category: {
        type: Sequelize.ENUM("clothes", "accessory", "background", "special"),
        allowNull: false,
        defaultValue: "clothes",
      },
      rarity: {
        type: Sequelize.ENUM("common", "rare", "epic", "legendary"),
        allowNull: false,
        defaultValue: "common",
      },
      emoji: { type: Sequelize.STRING(10), defaultValue: "\u{1F455}" },
      image: { type: Sequelize.STRING(255), allowNull: true },
      effect: { type: Sequelize.JSON, allowNull: true },
      price: { type: Sequelize.DECIMAL(10, 2), defaultValue: 0, allowNull: false },
      require_level: { type: Sequelize.INTEGER, defaultValue: 10, allowNull: false },
      source: { type: Sequelize.STRING(20), defaultValue: "shop" },
      status: { type: Sequelize.INTEGER, defaultValue: 1, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // pet_cosmetic_ownerships
    await queryInterface.createTable("pet_cosmetic_ownerships", {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      pet_id: { type: Sequelize.INTEGER, allowNull: false },
      cosmetic_id: { type: Sequelize.INTEGER, allowNull: false },
      is_equipped: { type: Sequelize.BOOLEAN, defaultValue: false, allowNull: false },
      equipped_at: { type: Sequelize.DATE, allowNull: true },
      obtained_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      source: { type: Sequelize.STRING(20), defaultValue: "shop" },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex("pet_cosmetic_ownerships", ["pet_id", "cosmetic_id"], {
      unique: true,
    });
    await queryInterface.addIndex("pet_cosmetic_ownerships", ["pet_id", "is_equipped"]);
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable("pet_cosmetic_ownerships");
    await queryInterface.dropTable("pet_cosmetics");
  },
};
