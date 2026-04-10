jest.mock('../../src/models', () => ({
  Role: { findAll: jest.fn() },
  Permission: {},
  User: {},
  UserRole: {},
  PasswordReset: {},
  Address: {},
  Favorite: {},
  History: {},
}));

describe('Permission Service', () => {
  let getPermissionsByRoles;
  let Role, Permission;

  beforeEach(() => {
    jest.resetAllMocks();

    const models = require('../../src/models');
    Role = models.Role;
    Permission = models.Permission;
    getPermissionsByRoles = require('../../src/services/permission.service').getPermissionsByRoles;
  });

  describe('getPermissionsByRoles', () => {
    it('returns unique permission names from multiple roles', async () => {
      Role.findAll.mockResolvedValue([
        { name: 'admin', Permissions: [{ name: 'user:read' }, { name: 'user:write' }] },
        { name: 'user', Permissions: [{ name: 'user:read' }, { name: 'product:read' }] },
      ]);

      const result = await getPermissionsByRoles(['admin', 'user']);

      expect(result).toEqual(expect.arrayContaining(['user:read', 'user:write', 'product:read']));
      expect(result.length).toBe(3);
    });

    it('returns empty array for roles with no permissions', async () => {
      Role.findAll.mockResolvedValue([{ name: 'guest', Permissions: [] }]);

      const result = await getPermissionsByRoles(['guest']);

      expect(result).toEqual([]);
    });

    it('returns empty array for non-existent roles', async () => {
      Role.findAll.mockResolvedValue([]);

      const result = await getPermissionsByRoles(['nonexistent']);

      expect(result).toEqual([]);
    });

    it('deduplicates permission names across roles', async () => {
      Role.findAll.mockResolvedValue([
        { name: 'role1', Permissions: [{ name: 'common:perm' }, { name: 'role1:perm' }] },
        { name: 'role2', Permissions: [{ name: 'common:perm' }, { name: 'role2:perm' }] },
      ]);

      const result = await getPermissionsByRoles(['role1', 'role2']);

      expect(result).toEqual(expect.arrayContaining(['common:perm', 'role1:perm', 'role2:perm']));
      expect(result.length).toBe(3);
    });

    it('queries roles with included permissions', async () => {
      Role.findAll.mockResolvedValue([]);

      await getPermissionsByRoles(['admin']);

      expect(Role.findAll).toHaveBeenCalledWith({
        where: { name: ['admin'] },
        include: [{ model: Permission, attributes: ['name'] }],
      });
    });
  });
});
