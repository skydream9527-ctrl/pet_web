const { success, error, paginated } = require('../../../utils/response');
const productService = require('../services/product.service');

async function getCategories(req, res) {
  try {
    const tree = await productService.getCategoryTree();
    return success(res, tree);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function getProducts(req, res) {
  try {
    const result = await productService.getProductList(req.query);
    return paginated(res, result.list, result.pagination);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function getProduct(req, res) {
  try {
    const product = await productService.getProductDetail(req.params.id);
    if (!product) return error(res, 7003, '商品不存在', 404);
    return success(res, product);
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

async function createProduct(req, res) {
  try {
    const product = await productService.createProduct(req.body);
    return success(res, product, '创建成功', 201);
  } catch (err) {
    return error(res, 5001, err.message, 400);
  }
}

async function updateProduct(req, res) {
  try {
    const product = await productService.updateProduct(req.params.id, req.body);
    return success(res, product, '更新成功');
  } catch (err) {
    return error(res, 5001, err.message, 400);
  }
}

async function deleteProduct(req, res) {
  try {
    const ok = await productService.deleteProduct(req.params.id);
    if (!ok) return error(res, 7003, '商品不存在', 404);
    return success(res, null, '已下架');
  } catch (err) {
    return error(res, 5001, err.message, 500);
  }
}

module.exports = { getCategories, getProducts, getProduct, createProduct, updateProduct, deleteProduct };
