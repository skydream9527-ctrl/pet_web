'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // 1. shop_categories
    await queryInterface.createTable('shop_categories', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(50), allowNull: false },
      parent_id: { type: Sequelize.INTEGER, allowNull: true },
      icon: { type: Sequelize.STRING(255), allowNull: true },
      sort: { type: Sequelize.INTEGER, defaultValue: 0 },
      status: { type: Sequelize.TINYINT, defaultValue: 1 },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
    });

    // 2. shop_products
    await queryInterface.createTable('shop_products', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      category_id: { type: Sequelize.INTEGER, allowNull: false },
      name: { type: Sequelize.STRING(100), allowNull: false },
      subtitle: { type: Sequelize.STRING(200), allowNull: true },
      type: {
        type: Sequelize.ENUM('food', 'toy', 'accessory'),
        allowNull: false,
        defaultValue: 'food',
      },
      price: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      original_price: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      image: { type: Sequelize.STRING(500), allowNull: true },
      images: { type: Sequelize.JSON, allowNull: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      stock: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      sales_count: { type: Sequelize.INTEGER, defaultValue: 0 },
      rating: { type: Sequelize.DECIMAL(2, 1), defaultValue: 5.0 },
      effect: { type: Sequelize.JSON, allowNull: true },
      customization: { type: Sequelize.JSON, allowNull: true },
      status: { type: Sequelize.TINYINT, defaultValue: 1 },
      tags: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
    });

    // 3. shop_user_items
    await queryInterface.createTable('shop_user_items', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: { type: Sequelize.INTEGER, allowNull: false },
      product_id: { type: Sequelize.INTEGER, allowNull: false },
      quantity: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
    });
    await queryInterface.addIndex('shop_user_items', ['user_id', 'product_id'], { unique: true });

    // 4. shop_orders
    await queryInterface.createTable('shop_orders', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      order_no: { type: Sequelize.STRING(32), unique: true, allowNull: false },
      user_id: { type: Sequelize.INTEGER, allowNull: false },
      total_amount: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      status: {
        type: Sequelize.ENUM('pending', 'paid', 'completed', 'cancelled', 'refunded'),
        allowNull: false,
        defaultValue: 'pending',
      },
      payment_method: { type: Sequelize.STRING(20), allowNull: true },
      paid_at: { type: Sequelize.DATE, allowNull: true },
      remark: { type: Sequelize.STRING(200), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
    });

    // 5. shop_order_items
    await queryInterface.createTable('shop_order_items', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      order_id: { type: Sequelize.INTEGER, allowNull: false },
      product_id: { type: Sequelize.INTEGER, allowNull: false },
      product_name: { type: Sequelize.STRING(100), allowNull: false },
      product_image: { type: Sequelize.STRING(500), allowNull: true },
      price: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      quantity: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      subtotal: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: true },
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('shop_order_items');
    await queryInterface.dropTable('shop_orders');
    await queryInterface.dropTable('shop_user_items');
    await queryInterface.dropTable('shop_products');
    await queryInterface.dropTable('shop_categories');
  },
};
