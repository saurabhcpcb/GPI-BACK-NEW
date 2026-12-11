const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define(
    'FieldInspection',
    {
      id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'id',
        primaryKey: true,
        autoIncrement: true,
      },
      unitCode: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'unit_code',
        references: { model: 'industries', key: 'unit_code' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      inspectorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'inspector_id',
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      instituteId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'institute_id',
        references: { model: 'institutes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        field: 'status',
        defaultValue: 'DRAFT',
      },
      version: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'version',
        defaultValue: 1,
      },
      inspectionDate: {
        type: DataTypes.DATE(3),
        allowNull: true,
        field: 'inspection_date',
      },
      unitStatus: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'unit_status',
      },
      etpStatus: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'etp_status',
      },
      productionUnit: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'production_unit',
      },
      productionUnitOther: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'production_unit_other',
      },
      productionValue: {
        type: DataTypes.DECIMAL(18, 4),
        allowNull: true,
        field: 'production_value',
      },
      bypassObserved: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        field: 'bypass_observed',
      },
      bypassDetails: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'bypass_details',
      },
      bypassSample: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        field: 'bypass_sample',
      },
      bypassAddress: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'bypass_address',
      },
      cooperativeObserved: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        field: 'cooperative_observed',
      },
      cooperativeDetails: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'cooperative_details',
      },
      specificObservation: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'specific_observation',
      },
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
      bypassLatitude: {
        type: DataTypes.DECIMAL(10, 8),
        allowNull: true,
        field: 'bypass_latitude',
      },
      bypassLongitude: {
        type: DataTypes.DECIMAL(11, 8),
        allowNull: true,
        field: 'bypass_longitude',
      },
      gpsAccuracyMeters: {
        type: DataTypes.DOUBLE,
        allowNull: true,
        field: 'gps_accuracy_meters',
      },
      locationCapturedAt: {
        type: DataTypes.DATE(3),
        allowNull: true,
        field: 'location_captured_at',
      },
      submittedAt: {
        type: DataTypes.DATE(3),
        allowNull: true,
        field: 'submitted_at',
      },
      sourceSystem: {
        type: DataTypes.STRING(64),
        allowNull: false,
        field: 'source_system',
        defaultValue: 'MOBILE',
      },
      legacyTable: {
        type: DataTypes.STRING(64),
        allowNull: true,
        field: 'legacy_table',
      },
      legacyId: {
        type: DataTypes.STRING(128),
        allowNull: true,
        field: 'legacy_id',
      },
      legacyPayload: {
        type: DataTypes.JSON,
        allowNull: true,
        field: 'legacy_payload',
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
      tableName: 'field_inspections',
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
      indexes: [
        {
          unique: true,
          fields: ['source_system', 'legacy_table', 'legacy_id'],
        },
        {
          unique: true,
          name: 'field_inspections_unit_code_unique',
          fields: ['unit_code'],
        },
        { fields: ['inspector_id', 'inspection_date'] },
        { fields: ['unit_code', 'inspection_date'] },
        { fields: ['institute_id', 'inspection_date'] },
      ],
    },
  );
