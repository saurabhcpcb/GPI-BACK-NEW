const { Op } = require('sequelize');
const { defined, plain } = require('../../../database/query-helpers');
const { findPage } = require('../../../common/utils/list-query.util');
class MasterDataService {
  db;
  logger;
  constructor(db, logger) {
    this.db = db;
    this.logger = logger;
  }
  async getStates(query) {
    return findPage(this.db.models.state, query, {
        order: [['name', 'asc']],
        transaction: this.db.transaction,
        searchFields: ['name'],
      });
  }
  async getUserRoles(query) {
    return findPage(this.db.models.userRole, query, {
        where: defined({ status: true }),
        attributes: ['id', 'roleName'],
        order: [['id', 'asc']],
        transaction: this.db.transaction,
        searchFields: ['role_name'],
      });
  }
  async getDistricts(stateId, stateName, query) {
    let where = {};
    if (stateId) {
      where = { stateId: Number(stateId) };
    } else if (stateName) {
      const dbState = await plain(
        this.db.models.state.findOne({
          where: defined({
            name: { [Op.eq]: stateName },
          }),
          transaction: this.db.transaction,
        }),
      );
      if (dbState) {
        where = { stateId: dbState.id };
      } else {
        where = { stateId: -1 };
      }
    }
    return findPage(this.db.models.district, query, {
        where: defined(where),
        order: [['name', 'asc']],
        transaction: this.db.transaction,
        searchFields: ['name'],
      });
  }
  async getTributaries(query) {
    return findPage(this.db.models.tributary, query, {
        where: defined({ status: true }),
        order: [['name', 'asc']],
        transaction: this.db.transaction,
        searchFields: ['name'],
      });
  }
  async getOperationalStatuses(query) {
    return findPage(this.db.models.operationalStatus, query, {
        where: defined({ status: true }),
        order: [['id', 'asc']],
        transaction: this.db.transaction,
        searchFields: ['name'],
      });
  }
  async getInspectionLookup(category, query) {
    return findPage(this.db.models.inspectionLookup, query, {
        where: { category, status: true },
        attributes: ['id', 'code', 'name'],
        order: [['id', 'asc']],
        transaction: this.db.transaction,
        searchFields: ['code', 'name'],
      });
  }
}
module.exports = { MasterDataService };
