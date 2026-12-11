const { Op } = require('sequelize');
const { defined, plain } = require('../database/query-helpers');
const {
  ForbiddenException,
  ServiceUnavailableException,
} = require('../common/errors');
class IndustryAccessService {
  db;
  constructor(db) {
    this.db = db;
  }
  async user(userId, db = this.db) {
    const user = await plain(
      db.models.user.findOne({
        where: defined({
          id: userId,
        }),
        include: [
          {
            association: 'userRole',
          },
          {
            association: 'userDetail',
          },
        ],
        transaction: db.transaction,
      }),
    );
    if (!user?.status || !user.userRole.status)
      throw new ForbiddenException('Active user and role required');
    return user;
  }
  async requireManager(userId) {
    const user = await this.user(userId);
    if (!['Admin', 'CPCB'].includes(user.userRole.roleName))
      throw new ForbiddenException(
        'Only CPCB/Admin can manage industries and allocations',
      );
    return user;
  }
  async requireInstitute(userId, db = this.db) {
    return this.activeInstitute(await this.user(userId, db), db);
  }
  async activeInstitute(user, db) {
    const instituteId = user.userDetail?.instituteId;
    if (user.userRole.roleName !== 'Institute' || !instituteId)
      throw new ForbiddenException(
        'An Institute account with an institute mapping is required',
      );
    const institute = await plain(
      db.models.institute.findOne({
        where: defined({
          id: instituteId,
        }),
        transaction: db.transaction,
      }),
    );
    if (!institute?.status)
      throw new ForbiddenException('Active institute required');
    return instituteId;
  }
  async industries(userId, db = this.db) {
    return this.industryScope(await this.user(userId, db), db);
  }
  async industryScope(user, db) {
    const role = user.userRole.roleName;
    if (['Admin', 'CPCB'].includes(role)) return {};
    if (role === 'Institute') {
      const instituteId = await this.activeInstitute(user, db);
      return { allocatedInstituteId: instituteId };
    }
    if (role === 'Sector' && user.userDetail?.sectorId)
      return { sectorId: user.userDetail.sectorId };
    if (role === 'SPCB') {
      const spcb = user.userDetail?.spcbId
        ? await plain(
            db.models.spcb.findOne({
              where: defined({
                id: user.userDetail.spcbId,
              }),
              transaction: db.transaction,
            }),
          )
        : null;
      const stateValue = spcb?.state || user.userDetail?.state;
      if (stateValue) {
        const state = await plain(
          db.models.state.findOne({
            where: defined(
              /^\d+$/.test(stateValue)
                ? {
                    id: {
                      [Op.in]:
                        Number(stateValue) <= 2147483647
                          ? [Number(stateValue)]
                          : [],
                    },
                  }
                : { name: stateValue },
            ),
            transaction: db.transaction,
          }),
        );
        if (state)
          return { state: { [Op.in]: [String(state.id), state.name] } };
      }
      throw new ForbiddenException(
        'State/SPCB account requires a valid state mapping',
      );
    }
    throw new ForbiddenException(
      'Industry visibility is not configured for this role or its mapping is missing',
    );
  }
  async reportScope(userId, db = this.db) {
    const scope = await this.industries(userId, db);
    if (!Reflect.ownKeys(scope).length) return {};
    const rows = await db.models.industry.findAll({
      where: defined(scope),
      attributes: ['unitCode'],
      transaction: db.transaction,
    });
    return { unitCode: { [Op.in]: rows.map((row) => row.unitCode) } };
  }
  async inspectionCountsScope(userId, db = this.db) {
    const user = await this.user(userId, db);
    const role = user.userRole.roleName;
    if (['RO', 'RD'].includes(role)) {
      const detail = await plain(
        db.models.userDetail.findOne({
          where: { userId },
          attributes: ['regionalOffice'],
          transaction: db.transaction,
        }),
      ).catch((error) => {
        if (error.parent?.code !== 'ER_BAD_FIELD_ERROR') throw error;
        throw new ServiceUnavailableException(
          'Regional office reporting requires migration 20261201090000_user_regional_office',
        );
      });
      const regionalOffice = detail?.regionalOffice?.trim();
      if (!regionalOffice)
        throw new ForbiddenException('Regional office mapping is required');
      return { industry: { regionalOffice }, inspection: {} };
    }
    const industry = await this.industryScope(user, db);
    const inspection =
      role === 'Institute'
        ? {
            [Op.or]: [
              { instituteId: industry.allocatedInstituteId },
              { instituteId: null },
            ],
          }
        : {};
    return { industry, inspection };
  }
  async inspections(userId, db = this.db) {
    const user = await this.user(userId, db);
    if (['Admin', 'CPCB'].includes(user.userRole.roleName)) return {};
    const scope = await this.reportScope(userId, db);
    if (user.userRole.roleName === 'Institute') {
      const instituteId = user.userDetail.instituteId;
      return { [Op.or]: [{ instituteId }, { instituteId: null, ...scope }] };
    }
    return scope;
  }
}
module.exports = { IndustryAccessService };
