const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define(
    'OperationalStatus',
    {
      id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'id',
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'name',
        unique: true,
      },
      code: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'code',
        unique: true,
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
      tableName: 'operational_statuses',
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
      indexes: [],
    },
  );
