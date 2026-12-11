const {
  defined,
  plain,
  createAndFetch,
  updateAndFetch,
  destroyAndFetch,
  withTransaction,
} = require('../../../database/query-helpers');
const { NotFoundException } = require('../../../common/errors');
const { findPage } = require('../../../common/utils/list-query.util');
class InstituteService {
  db;
  logger;
  constructor(db, logger) {
    this.db = db;
    this.logger = logger;
  }
  async create(dto) {
    return withTransaction(this.db, async (tx) => {
      return createAndFetch(tx.models.institute, dto, {
        transaction: tx.transaction,
      });
    });
  }
  async findAll(query) {
    return findPage(this.db.models.institute, query, {
        order: [['createdAt', 'desc']],
        transaction: this.db.transaction,
        searchFields: ['name', 'email', 'state', 'district', 'pincode'],
      });
  }
  async findOne(id, db = this.db) {
    const institute = await plain(
      db.models.institute.findOne({
        where: defined({
          id,
        }),
        transaction: db.transaction,
      }),
    );
    if (!institute) {
      throw new NotFoundException(`Institute with ID ${id} not found`);
    }
    return institute;
  }
  async update(id, dto) {
    return withTransaction(this.db, async (tx) => {
      await this.findOne(id, tx);
      return updateAndFetch(tx.models.institute, dto, {
        where: defined({
          id,
        }),
        transaction: tx.transaction,
      });
    });
  }
  async remove(id) {
    await this.findOne(id);
    return destroyAndFetch(this.db.models.institute, {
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
        tx.models.institute,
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
module.exports = { InstituteService };
