const { Op, col, fn, where: sqlWhere } = require('sequelize');
const { defined, plain } = require('../../database/query-helpers');

async function findPage(model, query, options = {}) {
  const { searchFields = [], ...findOptions } = options;
  const conditions = [findOptions.where ?? {}];
  if (query.search && searchFields.length) {
    conditions.push({
      [Op.or]: searchFields.map((field) =>
        sqlWhere(fn('LOCATE', query.search, col(`${model.name}.${field}`)), Op.gt, 0),
      ),
    });
  }
  const where = defined({ [Op.and]: conditions });
  const offset = (query.page - 1) * query.limit;
  const [totalCount, rows] = await Promise.all([
    model.count({
      where,
      ...(findOptions.include && { include: findOptions.include }),
      distinct: true,
      transaction: findOptions.transaction,
    }),
    model.findAll({
      ...findOptions,
      where,
      offset,
      limit: query.limit,
    }),
  ]);
  const data = await plain(rows);
  return {
    data,
    count: data.length,
    total_count: totalCount,
    page: query.page,
    limit: query.limit,
  };
}

module.exports = { findPage };
