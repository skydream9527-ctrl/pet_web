jest.mock('../../../src/modules/shop/models', () => ({
  UserItem: {
    findOrCreate: jest.fn(),
    findOne: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
  },
  Product: {},
}));

jest.mock('../../../src/config/database', () => ({}));

const inventoryService = require('../../../src/modules/shop/services/inventory.service');
const { UserItem } = require('../../../src/modules/shop/models');

describe('InventoryService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('addStock', () => {
    it('should create new item if not exists', async () => {
      const item = { quantity: 0, increment: jest.fn().mockResolvedValue(), reload: jest.fn().mockResolvedValue() };
      UserItem.findOrCreate.mockResolvedValue([item, true]);
      await inventoryService.addStock(1, 1, 5);
      expect(item.increment).toHaveBeenCalledWith('quantity', { by: 5 });
    });
  });

  describe('consumeStock', () => {
    it('should return null if item not found', async () => {
      UserItem.findOne.mockResolvedValue(null);
      const result = await inventoryService.consumeStock(1, 1, 1);
      expect(result).toBeNull();
    });

    it('should return null if insufficient stock', async () => {
      const item = { quantity: 0, reload: jest.fn() };
      UserItem.findOne.mockResolvedValue(item);
      UserItem.update.mockResolvedValue([0]); // no rows affected
      const result = await inventoryService.consumeStock(1, 1, 1);
      expect(result).toBeNull();
    });

    it('should consume successfully', async () => {
      const item = { quantity: 5, reload: jest.fn().mockResolvedValue() };
      UserItem.findOne.mockResolvedValue(item);
      UserItem.update.mockResolvedValue([1]); // 1 row affected
      const result = await inventoryService.consumeStock(1, 1, 1);
      expect(result).toBeDefined();
    });
  });

  describe('getUserInventory', () => {
    it('should return all items with quantity > 0', async () => {
      UserItem.findAll.mockResolvedValue([{ id: 1, quantity: 5 }]);
      const result = await inventoryService.getUserInventory(1);
      expect(result).toHaveLength(1);
    });
  });
});
