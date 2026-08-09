jest.mock('../../../src/modules/shop/models', () => ({
  Product: {
    findAndCountAll: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
  },
  Category: {
    findAll: jest.fn(),
    findByPk: jest.fn(),
  },
}));

const productService = require('../../../src/modules/shop/services/product.service');
const { Product, Category } = require('../../../src/modules/shop/models');

describe('ProductService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getCategoryTree', () => {
    it('should build tree from flat list', async () => {
      Category.findAll.mockResolvedValue([
        { id: 1, parentId: null, name: '食物', toJSON: () => ({ id: 1, parentId: null, name: '食物' }) },
        { id: 2, parentId: 1, name: '猫粮', toJSON: () => ({ id: 2, parentId: 1, name: '猫粮' }) },
      ]);
      const result = await productService.getCategoryTree();
      expect(result).toHaveLength(1);
      expect(result[0].children).toHaveLength(1);
    });
  });

  describe('getProductList', () => {
    it('should return paginated products', async () => {
      Product.findAndCountAll.mockResolvedValue({
        count: 1,
        rows: [{ id: 1, name: '小鱼干' }],
      });
      const result = await productService.getProductList({ page: 1, pageSize: 10, sort: 'newest' });
      expect(result.list).toHaveLength(1);
      expect(result.pagination.total).toBe(1);
    });

    it('should escape keyword wildcards', async () => {
      Product.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
      await productService.getProductList({ page: 1, pageSize: 10, keyword: '50%off' });
      // 检查调用参数中是否转义
      const callArgs = Product.findAndCountAll.mock.calls[0][0];
      expect(callArgs.where[require('sequelize').Op.or][0].name[require('sequelize').Op.like]).toContain('50\\%off');
    });
  });

  describe('getProductDetail', () => {
    it('should return product by id', async () => {
      Product.findByPk.mockResolvedValue({ id: 1, name: '小鱼干' });
      const result = await productService.getProductDetail(1);
      expect(result.id).toBe(1);
    });
  });

  describe('createProduct', () => {
    it('should throw if category not found', async () => {
      Category.findByPk.mockResolvedValue(null);
      await expect(productService.createProduct({ categoryId: 999, name: 'test', price: 10 }))
        .rejects.toThrow('分类不存在');
    });

    it('should create product', async () => {
      Category.findByPk.mockResolvedValue({ id: 1 });
      Product.create.mockResolvedValue({ id: 1, name: 'test' });
      const result = await productService.createProduct({ categoryId: 1, name: 'test', price: 10 });
      expect(result.id).toBe(1);
    });
  });

  describe('updateProduct', () => {
    it('should throw if product not found', async () => {
      Product.findByPk.mockResolvedValue(null);
      await expect(productService.updateProduct(999, {})).rejects.toThrow('商品不存在');
    });

    it('should update product', async () => {
      const product = { update: jest.fn().mockResolvedValue(true) };
      Product.findByPk.mockResolvedValue(product);
      await productService.updateProduct(1, { name: '新名称' });
      expect(product.update).toHaveBeenCalledWith({ name: '新名称' });
    });
  });

  describe('deleteProduct', () => {
    it('should return false if product not found', async () => {
      Product.findByPk.mockResolvedValue(null);
      const result = await productService.deleteProduct(999);
      expect(result).toBe(false);
    });

    it('should set status to 0 (soft delete)', async () => {
      const product = { update: jest.fn().mockResolvedValue(true) };
      Product.findByPk.mockResolvedValue(product);
      await productService.deleteProduct(1);
      expect(product.update).toHaveBeenCalledWith({ status: 0 });
    });
  });
});
