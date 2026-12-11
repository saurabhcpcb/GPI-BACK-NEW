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
class SpcbService {
  db;
  logger;
  constructor(db, logger) {
    this.db = db;
    this.logger = logger;
  }
  async create(dto) {
    return withTransaction(this.db, async (tx) => {
      return createAndFetch(tx.models.spcb, dto, {
        transaction: tx.transaction,
      });
    });
  }
  async findAll(query) {
    return findPage(this.db.models.spcb, query, {
        order: [['createdAt', 'desc']],
        transaction: this.db.transaction,
        searchFields: ['name', 'email', 'state', 'contact_no'],
      });
  }
  async findOne(id, db = this.db) {
    const spcb = await plain(
      db.models.spcb.findOne({
        where: defined({
          id,
        }),
        transaction: db.transaction,
      }),
    );
    if (!spcb) {
      throw new NotFoundException(`SPCB with ID ${id} not found`);
    }
    return spcb;
  }
  async update(id, dto) {
    return withTransaction(this.db, async (tx) => {
      await this.findOne(id, tx);
      return updateAndFetch(tx.models.spcb, dto, {
        where: defined({
          id,
        }),
        transaction: tx.transaction,
      });
    });
  }
  async remove(id) {
    await this.findOne(id);
    return destroyAndFetch(this.db.models.spcb, {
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
        tx.models.spcb,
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
module.exports = { SpcbService };
