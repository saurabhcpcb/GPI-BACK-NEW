const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define(
    'Industry',
    {
      id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'id',
        primaryKey: true,
        autoIncrement: true,
      },
      name: { type: DataTypes.STRING(191), allowNull: false, field: 'name' },
      address: { type: DataTypes.TEXT, allowNull: true, field: 'address' },
      latitude: {
        type: DataTypes.DECIMAL(10, 8),
        allowNull: true,
        field: 'latitude',
      },
      longitude: {
        type: DataTypes.DECIMAL(11, 8),
        allowNull: true,
        field: 'longitude',
      },
      unitCode: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'unit_code',
        unique: true,
      },
      state: { type: DataTypes.STRING(191), allowNull: false, field: 'state' },
      district: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'district',
      },
      regionalOffice: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'regional_office',
      },
      sectorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'sector_id',
        references: { model: 'sectors', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      operationalStatus: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'operational_status',
      },
      allocatedToId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'allocated_to_id',
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      allocatedInstituteId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'allocated_institute_id',
        references: { model: 'institutes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      tributary: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'tributary',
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
      tableName: 'industries',
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
      indexes: [{ fields: ['allocated_institute_id'] }],
    },
  );
