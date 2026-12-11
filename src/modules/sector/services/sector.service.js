const {
  defined,
  plain,
  createAndFetch,
  updateAndFetch,
  destroyAndFetch,
  withTransaction,
} = require('../../../database/query-helpers');
const { findPage } = require('../../../common/utils/list-query.util');
const {
  ConflictException,
  NotFoundException,
} = require('../../../common/errors');
class SectorService {
  db;
  logger;
  constructor(db, logger) {
    this.db = db;
    this.logger = logger;
  }
  async create(dto) {
    return withTransaction(this.db, async (tx) => {
      const existing = await plain(
        tx.models.sector.findOne({
          where: defined({
            name: dto.name,
          }),
          transaction: tx.transaction,
        }),
      );
      if (existing) {
        this.logger.warn(
          `Sector with name "${dto.name}" already exists`,
          'SectorService',
        );
        throw new ConflictException(
          `Sector with name "${dto.name}" already exists`,
        );
      }
      return createAndFetch(
        tx.models.sector,
        {
          name: dto.name,
          status: dto.status,
        },
        {
          transaction: tx.transaction,
        },
      );
    });
  }
  async findAll(query) {
    return findPage(this.db.models.sector, query, {
        order: [['createdAt', 'desc']],
        transaction: this.db.transaction,
        searchFields: ['name'],
      });
  }
  async findOne(id, db = this.db) {
    const sector = await plain(
      db.models.sector.findOne({
        where: defined({
          id,
        }),
        transaction: db.transaction,
      }),
    );
    if (!sector) {
      throw new NotFoundException(`Sector with ID ${id} not found`);
    }
    return sector;
  }
  async update(id, dto) {
    return withTransaction(this.db, async (tx) => {
      await this.findOne(id, tx);
      if (dto.name) {
        const existing = await plain(
          tx.models.sector.findOne({
            where: defined({
              name: dto.name,
            }),
            transaction: tx.transaction,
          }),
        );
        if (existing && existing.id !== id) {
          throw new ConflictException(
            `Sector with name "${dto.name}" already exists`,
          );
        }
      }
      return updateAndFetch(tx.models.sector, dto, {
        where: defined({
          id,
        }),
        transaction: tx.transaction,
      });
    });
  }
  async remove(id) {
    await this.findOne(id);
    return destroyAndFetch(this.db.models.sector, {
      where: defined({
        id,
      }),
      transaction: this.db.transaction,
    });
  }
  async toggleStatus(id, status) {
    return withTransaction(this.db, async (tx) => {
      await this.findOne(id, tx);
      return updateAndFetch(
        tx.models.sector,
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
module.exports = { SectorService };
