const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define(
    'InspectionLookup',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      category: { type: DataTypes.STRING(32), allowNull: false },
      code: { type: DataTypes.STRING(32), allowNull: false },
      name: { type: DataTypes.STRING(191), allowNull: false },
      status: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    {
      tableName: 'inspection_lookups',
      timestamps: false,
      indexes: [{ unique: true, fields: ['category', 'code'] }],
    },
  );
