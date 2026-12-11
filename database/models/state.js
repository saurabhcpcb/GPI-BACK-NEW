const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define(
    'State',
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
      code: { type: DataTypes.STRING(191), allowNull: true, field: 'code' },
    },
    {
      tableName: 'states',
      timestamps: false,
      createdAt: false,
      updatedAt: false,
      indexes: [],
    },
  );
