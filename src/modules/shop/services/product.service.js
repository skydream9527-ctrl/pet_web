const { Op } = require('sequelize');
const { Product, Category } = require('../models');

async function getCategoryTree() {
  const categories = await Category.findAll({
    where: { status: 1 },
    order: [['sort', 'DESC'], ['id', 'ASC']],
  });
  // 构建树
  const map = new Map();
  const roots = [];
  categories.forEach((c) => {
    map.set(c.id, { ...c.toJSON(), children: [] });
  });
  categories.forEach((c) => {
    if (c.parentId && map.has(c.parentId)) {
      map.get(c.parentId).children.push(map.get(c.id));
    } else {
      roots.push(map.get(c.id));
    }
  });
  return roots;
}

async function getProductList(query) {
  const { page, pageSize, categoryId, type, keyword, sort, minPrice, maxPrice } = query;
  const where = { status: 1 };
  if (categoryId) where.categoryId = categoryId;
  if (type) where.type = type;
  if (keyword) {
    const escaped = keyword.replace(/[%_\\]/g, '\\$&');
    where[Op.or] = [
      { name: { [Op.like]: `%${escaped}%` } },
      { subtitle: { [Op.like]: `%${escaped}%` } },
    ];
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined) where.price[Op.gte] = minPrice;
    if (maxPrice !== undefined) where.price[Op.lte] = maxPrice;
  }
  const order = [];
  switch (sort) {
    case 'price_asc': order.push(['price', 'ASC']); break;
    case 'price_desc': order.push(['price', 'DESC']); break;
    case 'sales_desc': order.push(['salesCount', 'DESC']); break;
    case 'rating_desc': order.push(['rating', 'DESC']); break;
    default: order.push(['createdAt', 'DESC']);
  }
  const { count, rows } = await Product.findAndCountAll({
    where,
    include: [{ model: Category, as: 'category', attributes: ['id', 'name'] }],
    limit: pageSize,
    offset: (page - 1) * pageSize,
    order,
  });
  return { list: rows, pagination: { total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) } };
}

async function getProductDetail(id) {
  const product = await Product.findByPk(id, {
    include: [{ model: Category, as: 'category' }],
  });
  return product;
}

async function createProduct(data) {
  const category = await Category.findByPk(data.categoryId);
  if (!category) throw new Error('分类不存在');
  return Product.create(data);
}

async function updateProduct(id, data) {
  const product = await Product.findByPk(id);
  if (!product) throw new Error('商品不存在');
  if (data.categoryId) {
    const category = await Category.findByPk(data.categoryId);
    if (!category) throw new Error('分类不存在');
  }
  await product.update(data);
  return product;
}

async function deleteProduct(id) {
  const product = await Product.findByPk(id);
  if (!product) return false;
  await product.update({ status: 0 });
  return true;
}

module.exports = {
  getCategoryTree,
  getProductList,
  getProductDetail,
  createProduct,
  updateProduct,
  deleteProduct,
};
