const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define(
    'District',
    {
      id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'id',
        primaryKey: true,
        autoIncrement: true,
      },
      name: { type: DataTypes.STRING(191), allowNull: false, field: 'name' },
      stateId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'state_id',
        references: { model: 'states', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
    },
    {
      tableName: 'districts',
      timestamps: false,
      createdAt: false,
      updatedAt: false,
      indexes: [],
    },
  );
