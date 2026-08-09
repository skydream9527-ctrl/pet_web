const Category = require('./Category');
const Product = require('./Product');
const UserItem = require('./UserItem');
const Order = require('./Order');
const OrderItem = require('./OrderItem');
const { User } = require('../../../models');

// 关联关系
Category.hasMany(Category, { as: 'children', foreignKey: 'parentId' });
Category.belongsTo(Category, { as: 'parent', foreignKey: 'parentId' });

Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

User.hasMany(UserItem, { foreignKey: 'userId', as: 'items' });
UserItem.belongsTo(User, { foreignKey: 'userId' });
UserItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
Product.hasMany(UserItem, { foreignKey: 'productId' });

User.hasMany(Order, { foreignKey: 'userId', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'userId' });
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId' });
OrderItem.belongsTo(Product, { foreignKey: 'productId' });

module.exports = { Category, Product, UserItem, Order, OrderItem };
