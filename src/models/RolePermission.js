const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RolePermission = sequelize.define(
  'RolePermission',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    roleId: {
      type: DataTypes.INTEGER,
      field: 'role_id',
      allowNull: false,
    },
    permissionId: {
      type: DataTypes.INTEGER,
      field: 'permission_id',
      allowNull: false,
    },
  },
  {
    tableName: 'role_permissions',
    underscored: true,
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['roleId', 'permissionId'],
      },
    ],
  }
);

module.exports = RolePermission;
