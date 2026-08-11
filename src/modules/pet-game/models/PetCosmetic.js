const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const PetCosmetic = sequelize.define(
  'PetCosmetic',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    petId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    cosmeticId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    isEquipped: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      comment: '是否已装备',
    },
    equippedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '装备时间',
    },
    obtainedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false,
      comment: '获得时间',
    },
    source: {
      type: DataTypes.STRING(20),
      defaultValue: 'shop',
      comment: '获得来源',
    },
  },
  {
    tableName: 'pet_cosmetic_ownerships',
    underscored: true,
    timestamps: true,
    indexes: [{ unique: true, fields: ['petId', 'cosmeticId'] }],
  }
);

module.exports = PetCosmetic;
