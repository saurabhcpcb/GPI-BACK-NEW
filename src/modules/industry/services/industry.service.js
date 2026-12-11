const { Op, col, fn, literal, where: sqlWhere } = require('sequelize');
const {
  defined,
  plain,
  createAndFetch,
  updateAndFetch,
  destroyAndFetch,
  withTransaction,
} = require('../../../database/query-helpers');
const {
  ConflictException,
  NotFoundException,
  BadRequestException,
} = require('../../../common/errors');
const { resolveIndustryLocations } = require('../../../services/industry-list-query');
class IndustryService {
  db;
  logger;
  access;
  constructor(db, logger, access) {
    this.db = db;
    this.logger = logger;
    this.access = access;
  }
  async allocation(dto, db) {
    let instituteId = dto.allocatedInstituteId;
    if (dto.allocatedToId != null) {
      const officer = await plain(
        db.models.user.findOne({
          where: defined({
            id: dto.allocatedToId,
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
      if (
        !officer?.status ||
        !officer.userRole.status ||
        officer.userRole.roleName !== 'Institute' ||
        !officer.userDetail?.instituteId
      )
        throw new BadRequestException(
          'Allocated officer must be an active Institute user with an institute mapping',
        );
      if (instituteId != null && instituteId !== officer.userDetail.instituteId)
        throw new BadRequestException(
          'Officer does not belong to the selected institute',
        );
      instituteId = officer.userDetail.instituteId;
    }
    if (instituteId != null) {
      const institute = await plain(
        db.models.institute.findOne({
          where: defined({
            id: instituteId,
          }),
          transaction: db.transaction,
        }),
      );
      if (!institute?.status)
        throw new BadRequestException('Select an active institute');
      return {
        allocatedInstituteId: instituteId,
        allocatedToId: dto.allocatedToId ?? null,
      };
    }
    if (dto.allocatedInstituteId === null || dto.allocatedToId === null)
      return { allocatedInstituteId: null, allocatedToId: null };
    return {};
  }
  async create(dto) {
    return withTransaction(this.db, async (tx) => {
      const existingUnit = await plain(
        tx.models.industry.findOne({
          where: defined({
            unitCode: dto.unitCode,
          }),
          transaction: tx.transaction,
        }),
      );
      if (existingUnit) {
        throw new ConflictException(
          `Industry with Unit Code "${dto.unitCode}" already exists`,
        );
      }
      return createAndFetch(
        tx.models.industry,
        { ...dto, ...(await this.allocation(dto, tx)) },
        {
          include: [
            {
              association: 'sector',
            },
            {
              association: 'allocatedTo',
              attributes: ['id', 'fName', 'lName', 'email'],
            },
          ],
          transaction: tx.transaction,
        },
      );
    });
  }
  async findAll(
    userId,
    { search, is_inspected: isInspected, page = 1, limit = 20 } = {},
  ) {
    const searchFilter = search
      ? {
          [Op.or]: ['name', 'unit_code'].map((field) =>
            sqlWhere(fn('LOCATE', search, col(`Industry.${field}`)), Op.gt, 0),
          ),
        }
      : null;
    const where = {
      [Op.and]: [
        await this.access.industries(userId),
        ...(searchFilter ? [searchFilter] : []),
        ...(isInspected === undefined
          ? []
          : [
              literal(
                `${isInspected ? '' : 'NOT '}EXISTS (SELECT 1 FROM \`field_inspections\` AS \`inspection_filter\` WHERE \`inspection_filter\`.\`unit_code\` = \`Industry\`.\`unit_code\`)`,
              ),
            ]),
      ],
    };
    const offset = (page - 1) * limit;
    const [count, data] = await Promise.all([
      this.db.models.industry.count({
        where: defined(where),
        transaction: this.db.transaction,
      }),
      this.db.models.industry.findAll({
        where: defined(where),
        include: [
          { association: 'sector' },
          {
            association: 'allocatedTo',
            attributes: ['id', 'fName', 'lName', 'email'],
          },
        ],
        order: [['createdAt', 'desc']],
        offset,
        limit,
        transaction: this.db.transaction,
      }),
    ]);
    const locatedRecords = await resolveIndustryLocations(
      this.db,
      await plain(data),
    );
    const records = locatedRecords.map(({ state, district, ...industry }) =>
      industry,
    );
    return {
      data: records,
      count: records.length,
      totalCount: count,
      page,
      limit,
    };
  }
  async findOne(id, userId, db = this.db) {
    const industry = await plain(
      db.models.industry.findOne({
        where: defined({
          id,
          ...(userId !== undefined ? await this.access.industries(userId) : {}),
        }),
        include: [
          {
            association: 'sector',
          },
          {
            association: 'allocatedTo',
            attributes: ['id', 'fName', 'lName', 'email'],
          },
        ],
        transaction: db.transaction,
      }),
    );
    if (!industry) {
      throw new NotFoundException(`Industry with ID ${id} not found`);
    }
    return industry;
  }
  async update(id, dto) {
    return withTransaction(this.db, async (tx) => {
      await this.findOne(id, undefined, tx);
      if (dto.unitCode) {
        const existing = await plain(
          tx.models.industry.findOne({
            where: defined({
              unitCode: dto.unitCode,
            }),
            transaction: tx.transaction,
          }),
        );
        if (existing && existing.id !== id) {
          throw new ConflictException(
            `Industry with Unit Code "${dto.unitCode}" already exists`,
          );
        }
      }
      return updateAndFetch(
        tx.models.industry,
        { ...dto, ...(await this.allocation(dto, tx)) },
        {
          where: defined({
            id,
          }),
          include: [
            {
              association: 'sector',
            },
            {
              association: 'allocatedTo',
              attributes: ['id', 'fName', 'lName', 'email'],
            },
          ],
          transaction: tx.transaction,
        },
      );
    });
  }
  async remove(id) {
    await this.findOne(id);
    return destroyAndFetch(this.db.models.industry, {
      where: defined({
        id,
      }),
      transaction: this.db.transaction,
    });
  }
  async toggleStatus(id, status) {
    return withTransaction(this.db, async (tx) => {
      await this.findOne(id, undefined, tx);
      return updateAndFetch(
        tx.models.industry,
        { status },
        {
          where: defined({
            id,
          }),
          transaction: tx.transaction,
        },
      );
    });
  }
}
module.exports = { IndustryService };
