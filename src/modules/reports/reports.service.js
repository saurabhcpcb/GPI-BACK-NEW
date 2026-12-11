const { Op, Transaction, col, fn, where: sqlWhere } = require('sequelize');
const {
  defined,
  plain,
  withTransaction,
} = require('../../database/query-helpers');
const { BadRequestException } = require('../../common/errors');
const { listIndustryDetails } = require('../../services/industry-list-query');
const { inspectionStatuses } = require('./inspection-report-status');

function allottedWhere(scope, status, search) {
  return {
    allocatedInstituteId: { [Op.ne]: null },
    ...scope.industry,
    ...(status === 'inspection_pending' && {
      '$fieldInspections.id$': { [Op.is]: null },
    }),
    ...(search && {
      [Op.or]: ['name', 'unit_code'].map((column) =>
        sqlWhere(fn('LOCATE', search, col(`Industry.${column}`)), Op.gt, 0),
      ),
    }),
  };
}

function inspectionInclude(scope, status) {
  if (status === 'allotted') return [];
  const pending = status === 'inspection_pending';
  return [
    {
      association: 'fieldInspections',
      attributes: [],
      required: !pending,
      // The pending filter keeps only unmatched industries, one row per industry.
      ...(pending && { duplicating: false }),
      where: {
        ...scope.inspection,
        status: { [Op.in]: inspectionStatuses[pending ? 'completed' : status] },
      },
    },
  ];
}

function countAllotted(
  tx,
  scope,
  status,
  where = allottedWhere(scope, status),
) {
  return tx.models.industry.count({
    where,
    include: inspectionInclude(scope, status),
    distinct: true,
    transaction: tx.transaction,
  });
}
function emptyGroup(group) {
  return {
    ...group,
    totalIndustries: 0,
    inspectionCompleted: 0,
    inspectionPending: 0,
    finalReportCompleted: 0,
    finalReportPending: 0,
  };
}
function countIndustry(groups, key, group, completed, allotted) {
  const counts = groups.get(key) ?? emptyGroup(group);
  counts.totalIndustries++;
  if (completed) {
    counts.inspectionCompleted++;
    // Final report submission is not tracked yet.
    if (allotted) counts.finalReportPending++;
  } else {
    counts.inspectionPending++;
  }
  groups.set(key, counts);
}
class ReportsService {
  db;
  access;
  constructor(db, access) {
    this.db = db;
    this.access = access;
  }
  async industries(userId, { type, value, search, page = 1, limit = 20 }) {
    // console.log(userId);return false;
    const scope = await this.access.industries(userId);
    let filter;
    switch (type) {
      case 'state': {
        const id = this.groupId(value);
        const state = await plain(
          this.db.models.state.findOne({
            where: defined({
              id,
            }),
            attributes: ['name'],
            transaction: this.db.transaction,
          }),
        );
        filter = {
          state: { [Op.in]: state ? [String(id), state.name] : [String(id)] },
        };
        break;
      }
      case 'ro':
        filter = { regionalOffice: value };
        break;
      case 'institute':
        filter = {
          allocatedInstituteId:
            value === 'unallocated' ? null : this.groupId(value),
        };
        break;
      case 'sector':
        filter = { sectorId: this.groupId(value) };
        break;
    }
    const where = {
      [Op.and]: [
        scope,
        filter,
        ...(search
          ? [
              {
                [Op.or]: ['name', 'unit_code'].map((column) =>
                  sqlWhere(
                    fn('LOCATE', search, col(`Industry.${column}`)),
                    Op.gt,
                    0,
                  ),
                ),
              },
            ]
          : []),
      ],
    };
    const skip = (page - 1) * limit;
    return withTransaction(
      this.db,
      async (tx) => {
        const count = await plain(
          tx.models.industry.count({
            where: defined(where),
            transaction: tx.transaction,
          }),
        );
        const data =
          skip < count
            ? await listIndustryDetails(tx, where, { offset: skip, limit })
            : [];
        return { data, count: data.length, total_count: count, page, limit };
      },
      { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
    );
  }
  groupId(value) {
    const id = Number(value);
    if (!/^\d+$/.test(value) || id < 1 || id > 2147483647)
      throw new BadRequestException('Value must be a positive integer ID');
    return id;
  }
  async inspectionCounts(userId) {
    return withTransaction(this.db, async (tx) => {
      const scope = await this.access.inspectionCountsScope(userId, tx);
      const totalAllottedIndustries = await countAllotted(
        tx,
        scope,
        'allotted',
      );
      const inspectedIndustries = await countAllotted(tx, scope, 'inspected');
      const completedIndustries = await countAllotted(tx, scope, 'completed');
      return {
        totalAllottedIndustries,
        inspectedIndustries,
        completedIndustries,
        inspectionPending: totalAllottedIndustries - completedIndustries,
        finalReportPending: completedIndustries,
      };
    });
  }
  async inspectionIndustries(userId, { status, page, limit, search }) {
    // Final report submission is not implemented yet. Every submitted inspection is eligible.
    const filter = status === 'final_report_pending' ? 'completed' : status;
    return withTransaction(this.db, async (tx) => {
      const scope = await this.access.inspectionCountsScope(userId, tx);
      const where = allottedWhere(scope, filter, search);
      const count = await countAllotted(tx, scope, filter, where);
      const offset = (page - 1) * limit;
      const data =
        offset < count
          ? await listIndustryDetails(
              tx,
              where,
              { offset, limit },
              inspectionInclude(scope, filter),
            )
          : [];
      return {
        data,
        count: data.length,
        total_count: count,
        page,
        limit,
      };
    });
  }
  async inspectionSummary(userId) {
    const [industryScope, inspectionScope] = await Promise.all([
      this.access.industries(userId),
      this.access.inspections(userId),
    ]);
    const [industries, states, sectors] = await Promise.all([
      plain(
        this.db.models.industry.findAll({
          where: defined(industryScope),
          order: [['id', 'asc']],
          attributes: [
            'id',
            'unitCode',
            'state',
            'regionalOffice',
            'sectorId',
            'allocatedInstituteId',
          ],
          include: [
            {
              association: 'sector',
              attributes: ['name'],
            },
            {
              association: 'allocatedInstitute',
              attributes: ['name'],
            },
            {
              association: 'fieldInspections',
              separate: true,
              where: defined({
                ...inspectionScope,
                status: 'SUBMITTED',
              }),
              limit: 1,
              attributes: ['id'],
            },
          ],
          transaction: this.db.transaction,
        }),
      ),
      plain(
        this.db.models.state.findAll({
          attributes: ['id', 'name'],
          transaction: this.db.transaction,
        }),
      ),
      plain(
        this.db.models.sector.findAll({
          attributes: ['id', 'name'],
          include: [
            { association: 'industries', attributes: [], required: true },
          ],
          group: ['Sector.id', 'Sector.name'],
          order: [['id', 'asc']],
          raw: true,
          transaction: this.db.transaction,
        }),
      ),
    ]);
    const stateNames = new Map(
      states.map(({ id, name }) => [String(id), name]),
    );
    const stateIds = new Map(states.map(({ id, name }) => [name, id]));
    const stateWise = new Map();
    const roWise = new Map();
    const instituteWise = new Map();
    const sectorWise = new Map(
      sectors.map(({ id, name }) => [
        id,
        emptyGroup({ sectorId: id, sectorName: name }),
      ]),
    );
    for (const industry of industries) {
      const completed = industry.fieldInspections.length > 0;
      const state = stateNames.get(industry.state) ?? industry.state;
      const stateId = stateIds.get(state) ?? null;
      const { regionalOffice, allocatedInstituteId: instituteId } = industry;
      const instituteName = industry.allocatedInstitute?.name ?? 'Unallocated';
      const { sectorId } = industry;
      const sectorName = industry.sector?.name ?? null;
      const allotted = instituteId != null;
      countIndustry(stateWise, state, { state, stateId }, completed, allotted);
      countIndustry(
        roWise,
        regionalOffice,
        { regionalOffice },
        completed,
        allotted,
      );
      countIndustry(
        sectorWise,
        sectorId,
        { sectorId, sectorName },
        completed,
        allotted,
      );
      countIndustry(
        instituteWise,
        instituteId,
        { instituteId, instituteName },
        completed,
        allotted,
      );
    }
    return {
      stateWise: [...stateWise.values()],
      roWise: [...roWise.values()],
      instituteWise: [...instituteWise.values()],
      sectorWise: [...sectorWise.values()],
    };
  }
}
module.exports = { ReportsService };
