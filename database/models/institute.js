const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define(
    'Institute',
    {
      id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'id',
        primaryKey: true,
        autoIncrement: true,
      },
      name: { type: DataTypes.STRING(191), allowNull: false, field: 'name' },
      email: { type: DataTypes.STRING(191), allowNull: false, field: 'email' },
      address: { type: DataTypes.TEXT, allowNull: false, field: 'address' },
      state: { type: DataTypes.STRING(191), allowNull: false, field: 'state' },
      district: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'district',
      },
      pincode: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'pincode',
      },
      status: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        field: 'status',
        defaultValue: true,
      },
      createdAt: {
        type: DataTypes.DATE(3),
        allowNull: false,
        field: 'created_at',
        defaultValue: DataTypes.NOW,
      },
      updatedAt: {
        type: DataTypes.DATE(3),
        allowNull: false,
        field: 'updated_at',
      },
    },
    {
      tableName: 'institutes',
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
      indexes: [],
    },
  );
