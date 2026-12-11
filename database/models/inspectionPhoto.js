const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define(
    'InspectionPhoto',
    {
      id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'id',
        primaryKey: true,
        autoIncrement: true,
      },
      inspectionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'inspection_id',
        references: { model: 'field_inspections', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      storageKey: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'storage_key',
      },
      mimeType: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'mime_type',
      },
      mediaField: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: 'photo',
        field: 'media_field',
      },
      size: { type: DataTypes.INTEGER, allowNull: false, field: 'size' },
      createdAt: {
        type: DataTypes.DATE(3),
        allowNull: false,
        field: 'created_at',
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: 'inspection_photos',
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: false,
      indexes: [{ fields: ['inspection_id'] }],
    },
  );
