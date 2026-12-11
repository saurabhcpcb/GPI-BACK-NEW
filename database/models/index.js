const fs = require('node:fs');
const path = require('node:path');
function defineModels(sequelize) {
  const models = {};
  for (const file of fs
    .readdirSync(__dirname)
    .filter((f) => f.endsWith('.js') && f !== 'index.js'))
    models[file.slice(0, -3)] = require(path.join(__dirname, file))(sequelize);
  models.user.hasOne(models.userDetail, {
    as: 'userDetail',
    foreignKey: 'userId',
    sourceKey: 'id',
    constraints: false,
  });
  models.user.belongsTo(models.userRole, {
    as: 'userRole',
    foreignKey: 'userRoleId',
    targetKey: 'id',
    constraints: false,
  });
  models.user.hasMany(models.industry, {
    as: 'allocatedIndustries',
    foreignKey: 'allocatedToId',
    sourceKey: 'id',
    constraints: false,
  });
  models.user.hasMany(models.fieldInspection, {
    as: 'fieldInspections',
    foreignKey: 'inspectorId',
    sourceKey: 'id',
    constraints: false,
  });
  models.userDetail.belongsTo(models.user, {
    as: 'user',
    foreignKey: 'userId',
    targetKey: 'id',
    constraints: false,
  });
  models.userRole.hasMany(models.user, {
    as: 'users',
    foreignKey: 'userRoleId',
    sourceKey: 'id',
    constraints: false,
  });
  models.institute.hasMany(models.industry, {
    as: 'industries',
    foreignKey: 'allocatedInstituteId',
    sourceKey: 'id',
    constraints: false,
  });
  models.institute.hasMany(models.fieldInspection, {
    as: 'inspections',
    foreignKey: 'instituteId',
    sourceKey: 'id',
    constraints: false,
  });
  models.industry.belongsTo(models.sector, {
    as: 'sector',
    foreignKey: 'sectorId',
    targetKey: 'id',
    constraints: false,
  });
  models.industry.belongsTo(models.user, {
    as: 'allocatedTo',
    foreignKey: 'allocatedToId',
    targetKey: 'id',
    constraints: false,
  });
  models.industry.belongsTo(models.institute, {
    as: 'allocatedInstitute',
    foreignKey: 'allocatedInstituteId',
    targetKey: 'id',
    constraints: false,
  });
  models.industry.hasMany(models.fieldInspection, {
    as: 'fieldInspections',
    foreignKey: 'unitCode',
    sourceKey: 'unitCode',
    constraints: false,
  });
  models.fieldInspection.belongsTo(models.institute, {
    as: 'institute',
    foreignKey: 'instituteId',
    targetKey: 'id',
    constraints: false,
  });
  models.fieldInspection.belongsTo(models.industry, {
    as: 'industry',
    foreignKey: 'unitCode',
    targetKey: 'unitCode',
    constraints: false,
  });
  models.fieldInspection.belongsTo(models.user, {
    as: 'inspector',
    foreignKey: 'inspectorId',
    targetKey: 'id',
    constraints: false,
  });
  models.fieldInspection.hasMany(models.inspectionPhoto, {
    as: 'photos',
    foreignKey: 'inspectionId',
    sourceKey: 'id',
    constraints: false,
  });
  models.inspectionPhoto.belongsTo(models.fieldInspection, {
    as: 'inspection',
    foreignKey: 'inspectionId',
    targetKey: 'id',
    constraints: false,
  });
  models.sector.hasMany(models.industry, {
    as: 'industries',
    foreignKey: 'sectorId',
    sourceKey: 'id',
    constraints: false,
  });
  models.state.hasMany(models.district, {
    as: 'districts',
    foreignKey: 'stateId',
    sourceKey: 'id',
    constraints: false,
  });
  models.district.belongsTo(models.state, {
    as: 'state',
    foreignKey: 'stateId',
    targetKey: 'id',
    constraints: false,
  });
  return models;
}
module.exports = { defineModels };
