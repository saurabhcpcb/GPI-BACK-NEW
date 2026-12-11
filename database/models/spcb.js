const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define(
    'Spcb',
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
      contactNo: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'contact_no',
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
      tableName: 'spcbs',
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
      indexes: [],
    },
  );
