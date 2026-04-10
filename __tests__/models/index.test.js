const { DataTypes } = require('sequelize');
const { sequelize } = require('../../src/config/database');
const {
  User,
  Role,
  Permission,
  UserRole,
  RolePermission,
  Address,
  Favorite,
  History,
  PasswordReset,
} = require('../../src/models');

describe('Models', () => {
  describe('User', () => {
    it('has correct tableName', () => {
      expect(User.tableName).toBe('users');
    });

    it('has underscored enabled', () => {
      expect(User.options.underscored).toBe(true);
    });

    it('has timestamps enabled', () => {
      expect(User.options.timestamps).toBe(true);
    });

    it('defines id as INTEGER PK autoIncrement', () => {
      const idAttr = User.rawAttributes.id;
      expect(idAttr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(idAttr.primaryKey).toBe(true);
      expect(idAttr.autoIncrement).toBe(true);
    });

    it('defines email as VARCHAR(100) unique', () => {
      const emailAttr = User.rawAttributes.email;
      expect(emailAttr.type instanceof DataTypes.STRING).toBe(true);
      expect(emailAttr.unique).toBe(true);
      expect(emailAttr.allowNull).toBe(false);
    });

    it('defines password as VARCHAR(255)', () => {
      const passwordAttr = User.rawAttributes.password;
      expect(passwordAttr.type instanceof DataTypes.STRING).toBe(true);
      expect(passwordAttr.allowNull).toBe(false);
    });

    it('defines nickname as VARCHAR(50)', () => {
      const nicknameAttr = User.rawAttributes.nickname;
      expect(nicknameAttr.type instanceof DataTypes.STRING).toBe(true);
      expect(nicknameAttr.allowNull).toBe(false);
    });

    it('defines avatar as VARCHAR(255) nullable', () => {
      const avatarAttr = User.rawAttributes.avatar;
      expect(avatarAttr.type instanceof DataTypes.STRING).toBe(true);
      expect(avatarAttr.allowNull).toBe(true);
    });

    it('defines status as TINYINT default 1', () => {
      const statusAttr = User.rawAttributes.status;
      expect(statusAttr.type instanceof DataTypes.TINYINT).toBe(true);
      expect(statusAttr.defaultValue).toBe(1);
    });

    it('defines emailVerified with field email_verified', () => {
      const attr = User.rawAttributes.emailVerified;
      expect(attr.type instanceof DataTypes.BOOLEAN).toBe(true);
      expect(attr.field).toBe('email_verified');
      expect(attr.defaultValue).toBe(false);
    });

    it('defines lastLoginAt with field last_login_at', () => {
      const attr = User.rawAttributes.lastLoginAt;
      expect(attr.type instanceof DataTypes.DATE).toBe(true);
      expect(attr.field).toBe('last_login_at');
      expect(attr.allowNull).toBe(true);
    });

    it('defines lastLoginIp with field last_login_ip', () => {
      const attr = User.rawAttributes.lastLoginIp;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.field).toBe('last_login_ip');
      expect(attr.allowNull).toBe(true);
    });
  });

  describe('Role', () => {
    it('has correct tableName', () => {
      expect(Role.tableName).toBe('roles');
    });

    it('defines id as INTEGER PK autoIncrement', () => {
      const idAttr = Role.rawAttributes.id;
      expect(idAttr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(idAttr.primaryKey).toBe(true);
      expect(idAttr.autoIncrement).toBe(true);
    });

    it('defines name as VARCHAR(50) unique', () => {
      const nameAttr = Role.rawAttributes.name;
      expect(nameAttr.type instanceof DataTypes.STRING).toBe(true);
      expect(nameAttr.unique).toBe(true);
      expect(nameAttr.allowNull).toBe(false);
    });

    it('defines displayName with field display_name', () => {
      const attr = Role.rawAttributes.displayName;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.field).toBe('display_name');
      expect(attr.allowNull).toBe(false);
    });

    it('defines description as VARCHAR(255) nullable', () => {
      const attr = Role.rawAttributes.description;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.allowNull).toBe(true);
    });
  });

  describe('Permission', () => {
    it('has correct tableName', () => {
      expect(Permission.tableName).toBe('permissions');
    });

    it('defines id as INTEGER PK autoIncrement', () => {
      const idAttr = Permission.rawAttributes.id;
      expect(idAttr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(idAttr.primaryKey).toBe(true);
      expect(idAttr.autoIncrement).toBe(true);
    });

    it('defines name as VARCHAR(100) unique', () => {
      const nameAttr = Permission.rawAttributes.name;
      expect(nameAttr.type instanceof DataTypes.STRING).toBe(true);
      expect(nameAttr.unique).toBe(true);
      expect(nameAttr.allowNull).toBe(false);
    });

    it('defines description as VARCHAR(255) nullable', () => {
      const attr = Permission.rawAttributes.description;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.allowNull).toBe(true);
    });

    it('defines module as VARCHAR(50)', () => {
      const attr = Permission.rawAttributes.module;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.allowNull).toBe(false);
    });
  });

  describe('UserRole', () => {
    it('has correct tableName', () => {
      expect(UserRole.tableName).toBe('user_roles');
    });

    it('defines userId with field user_id', () => {
      const attr = UserRole.rawAttributes.userId;
      expect(attr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(attr.field).toBe('user_id');
      expect(attr.allowNull).toBe(false);
    });

    it('defines roleId with field role_id', () => {
      const attr = UserRole.rawAttributes.roleId;
      expect(attr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(attr.field).toBe('role_id');
      expect(attr.allowNull).toBe(false);
    });

    it('has unique index on [userId, roleId]', () => {
      const indexes = UserRole.options.indexes;
      const uniqueIndex = indexes.find(
        (idx) => idx.unique && idx.fields.includes('userId') && idx.fields.includes('roleId')
      );
      expect(uniqueIndex).toBeDefined();
    });
  });

  describe('RolePermission', () => {
    it('has correct tableName', () => {
      expect(RolePermission.tableName).toBe('role_permissions');
    });

    it('defines roleId with field role_id', () => {
      const attr = RolePermission.rawAttributes.roleId;
      expect(attr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(attr.field).toBe('role_id');
      expect(attr.allowNull).toBe(false);
    });

    it('defines permissionId with field permission_id', () => {
      const attr = RolePermission.rawAttributes.permissionId;
      expect(attr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(attr.field).toBe('permission_id');
      expect(attr.allowNull).toBe(false);
    });

    it('has unique index on [roleId, permissionId]', () => {
      const indexes = RolePermission.options.indexes;
      const uniqueIndex = indexes.find(
        (idx) =>
          idx.unique && idx.fields.includes('roleId') && idx.fields.includes('permissionId')
      );
      expect(uniqueIndex).toBeDefined();
    });
  });

  describe('Address', () => {
    it('has correct tableName', () => {
      expect(Address.tableName).toBe('addresses');
    });

    it('defines userId with field user_id', () => {
      const attr = Address.rawAttributes.userId;
      expect(attr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(attr.field).toBe('user_id');
      expect(attr.allowNull).toBe(false);
    });

    it('defines name as VARCHAR(50)', () => {
      const attr = Address.rawAttributes.name;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.allowNull).toBe(false);
    });

    it('defines phone as VARCHAR(20)', () => {
      const attr = Address.rawAttributes.phone;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.allowNull).toBe(false);
    });

    it('defines province as VARCHAR(50)', () => {
      const attr = Address.rawAttributes.province;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.allowNull).toBe(false);
    });

    it('defines city as VARCHAR(50)', () => {
      const attr = Address.rawAttributes.city;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.allowNull).toBe(false);
    });

    it('defines district as VARCHAR(50)', () => {
      const attr = Address.rawAttributes.district;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.allowNull).toBe(false);
    });

    it('defines address as VARCHAR(255)', () => {
      const attr = Address.rawAttributes.address;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.allowNull).toBe(false);
    });

    it('defines isDefault with field is_default default false', () => {
      const attr = Address.rawAttributes.isDefault;
      expect(attr.type instanceof DataTypes.BOOLEAN).toBe(true);
      expect(attr.field).toBe('is_default');
      expect(attr.defaultValue).toBe(false);
    });
  });

  describe('Favorite', () => {
    it('has correct tableName', () => {
      expect(Favorite.tableName).toBe('favorites');
    });

    it('defines userId with field user_id', () => {
      const attr = Favorite.rawAttributes.userId;
      expect(attr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(attr.field).toBe('user_id');
      expect(attr.allowNull).toBe(false);
    });

    it('defines productId with field product_id', () => {
      const attr = Favorite.rawAttributes.productId;
      expect(attr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(attr.field).toBe('product_id');
      expect(attr.allowNull).toBe(false);
    });

    it('has unique index on [userId, productId]', () => {
      const indexes = Favorite.options.indexes;
      const uniqueIndex = indexes.find(
        (idx) => idx.unique && idx.fields.includes('userId') && idx.fields.includes('productId')
      );
      expect(uniqueIndex).toBeDefined();
    });
  });

  describe('History', () => {
    it('has correct tableName', () => {
      expect(History.tableName).toBe('browse_history');
    });

    it('has timestamps disabled', () => {
      expect(History.options.timestamps).toBe(false);
    });

    it('defines userId with field user_id', () => {
      const attr = History.rawAttributes.userId;
      expect(attr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(attr.field).toBe('user_id');
      expect(attr.allowNull).toBe(false);
    });

    it('defines productId with field product_id', () => {
      const attr = History.rawAttributes.productId;
      expect(attr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(attr.field).toBe('product_id');
      expect(attr.allowNull).toBe(false);
    });

    it('defines viewedAt with field viewed_at default NOW', () => {
      const attr = History.rawAttributes.viewedAt;
      expect(attr.type instanceof DataTypes.DATE).toBe(true);
      expect(attr.field).toBe('viewed_at');
      expect(attr.defaultValue).toBeDefined();
    });
  });

  describe('PasswordReset', () => {
    it('has correct tableName', () => {
      expect(PasswordReset.tableName).toBe('password_resets');
    });

    it('defines userId with field user_id', () => {
      const attr = PasswordReset.rawAttributes.userId;
      expect(attr.type instanceof DataTypes.INTEGER).toBe(true);
      expect(attr.field).toBe('user_id');
      expect(attr.allowNull).toBe(false);
    });

    it('defines token as VARCHAR(255)', () => {
      const attr = PasswordReset.rawAttributes.token;
      expect(attr.type instanceof DataTypes.STRING).toBe(true);
      expect(attr.allowNull).toBe(false);
    });

    it('defines expiresAt with field expires_at', () => {
      const attr = PasswordReset.rawAttributes.expiresAt;
      expect(attr.type instanceof DataTypes.DATE).toBe(true);
      expect(attr.field).toBe('expires_at');
      expect(attr.allowNull).toBe(false);
    });

    it('defines used as BOOLEAN default false', () => {
      const attr = PasswordReset.rawAttributes.used;
      expect(attr.type instanceof DataTypes.BOOLEAN).toBe(true);
      expect(attr.defaultValue).toBe(false);
    });
  });
});

describe('Model Associations', () => {
  describe('User - Role (M:N)', () => {
    it('User belongsToMany Role through UserRole', () => {
      const assoc = User.associations;
      expect(assoc.Roles).toBeDefined();
      expect(assoc.Roles.as).toBe('Roles');
      expect(assoc.Roles.through.model).toBe(UserRole);
    });

    it('Role belongsToMany User through UserRole', () => {
      const assoc = Role.associations;
      expect(assoc.Users).toBeDefined();
      expect(assoc.Users.as).toBe('Users');
      expect(assoc.Users.through.model).toBe(UserRole);
    });
  });

  describe('Role - Permission (M:N)', () => {
    it('Role belongsToMany Permission through RolePermission', () => {
      const assoc = Role.associations;
      expect(assoc.Permissions).toBeDefined();
      expect(assoc.Permissions.as).toBe('Permissions');
      expect(assoc.Permissions.through.model).toBe(RolePermission);
    });

    it('Permission belongsToMany Role through RolePermission', () => {
      const assoc = Permission.associations;
      expect(assoc.Roles).toBeDefined();
      expect(assoc.Roles.as).toBe('Roles');
      expect(assoc.Roles.through.model).toBe(RolePermission);
    });
  });

  describe('User - Address (1:M)', () => {
    it('User hasMany Address as addresses', () => {
      const assoc = User.associations;
      expect(assoc.addresses).toBeDefined();
      expect(assoc.addresses.as).toBe('addresses');
      expect(assoc.addresses.target).toBe(Address);
    });

    it('Address belongsTo User', () => {
      const assoc = Address.associations;
      expect(assoc.User).toBeDefined();
      expect(assoc.User.target).toBe(User);
    });
  });

  describe('User - Favorite (1:M)', () => {
    it('User hasMany Favorite as favorites', () => {
      const assoc = User.associations;
      expect(assoc.favorites).toBeDefined();
      expect(assoc.favorites.as).toBe('favorites');
      expect(assoc.favorites.target).toBe(Favorite);
    });

    it('Favorite belongsTo User', () => {
      const assoc = Favorite.associations;
      expect(assoc.User).toBeDefined();
      expect(assoc.User.target).toBe(User);
    });
  });

  describe('User - History (1:M)', () => {
    it('User hasMany History as history', () => {
      const assoc = User.associations;
      expect(assoc.history).toBeDefined();
      expect(assoc.history.as).toBe('history');
      expect(assoc.history.target).toBe(History);
    });

    it('History belongsTo User', () => {
      const assoc = History.associations;
      expect(assoc.User).toBeDefined();
      expect(assoc.User.target).toBe(User);
    });
  });

  describe('User - PasswordReset (1:M)', () => {
    it('User hasMany PasswordReset', () => {
      const assoc = User.associations;
      expect(assoc.PasswordResets).toBeDefined();
      expect(assoc.PasswordResets.target).toBe(PasswordReset);
    });

    it('PasswordReset belongsTo User', () => {
      const assoc = PasswordReset.associations;
      expect(assoc.User).toBeDefined();
      expect(assoc.User.target).toBe(User);
    });
  });
});
