const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'id',
        primaryKey: true,
        autoIncrement: true,
      },
      fName: { type: DataTypes.STRING(191), allowNull: true, field: 'f_name' },
      lName: { type: DataTypes.STRING(191), allowNull: true, field: 'l_name' },
      email: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'email',
        unique: true,
      },
      mobile: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'mobile',
        unique: true,
      },
      password: {
        type: DataTypes.STRING(191),
        allowNull: false,
        field: 'password',
      },
      profilePicture: {
        type: DataTypes.STRING(191),
        allowNull: true,
        field: 'profile_picture',
      },
      userRoleId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'user_role_id',
        references: { model: 'user_roles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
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
      tableName: 'users',
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
      indexes: [],
    },
  );
