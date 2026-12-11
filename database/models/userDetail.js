const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define(
    'UserDetail',
    {
      id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'id',
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'user_id',
        unique: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      designation: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'designation',
      },
      createdBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'created_by',
      },
      updatedBy: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'updated_by',
      },
      instituteName: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'institute_name',
      },
      instituteId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'institute_id',
      },
      spcbId: { type: DataTypes.INTEGER, allowNull: true, field: 'spcb_id' },
      sectorId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'sector_id',
      },
      state: { type: DataTypes.STRING(191), allowNull: true, field: 'state' },
      regionalOffice: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'regional_office',
      },
      district: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'district',
      },
      address: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'Address',
      },
      pincode: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'pincode',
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
      tableName: 'user_details',
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
      defaultScope: {
        attributes: { exclude: ['regionalOffice'] },
      },
      indexes: [],
    },
  );
