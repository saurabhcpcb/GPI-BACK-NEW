const { Transaction, Utils } = require('sequelize');

function value(row) {
  if (Array.isArray(row)) return row.map(value);
  return row && typeof row.get === 'function' ? row.get({ plain: true }) : row;
}
async function plain(query) {
  return value(await query);
}

// Context keeps the native Sequelize transaction explicit across service calls.
function withTransaction(db, work, options = {}) {
  if (db.transaction) return work(db);
  const { isolationLevel = Transaction.ISOLATION_LEVELS.REPEATABLE_READ } =
    options;
  return db.sequelize.transaction({ isolationLevel }, (transaction) =>
    work({ models: db.models, sequelize: db.sequelize, transaction }),
  );
}
async function createAndFetch(model, values, options = {}) {
  const row = await model.create(values, { transaction: options.transaction });
  if (options.include || options.attributes) {
    return plain(model.findByPk(row.get(model.primaryKeyAttribute), options));
  }
  return value(row);
}
async function updateAndFetch(model, values, options) {
  await model.update(values, {
    where: options.where,
    transaction: options.transaction,
  });
  return plain(model.findOne(options));
}
async function destroyAndFetch(model, options) {
  const row = await plain(model.findOne(options));
  await model.destroy(options);
  return row;
}
// Report edits lock their parent with a versioned UPDATE before saving child rows.
// Seeders also use this helper to leave existing credentials unchanged.
async function saveByKey(model, key, createValues, updateValues, options = {}) {
  const [row, created] = await model.findOrCreate({
    where: key,
    defaults: createValues,
    ...options,
  });
  if (!created && Object.keys(updateValues).length)
    await row.update(updateValues, options);
  return value(row);
}
async function affected(query) {
  const result = await query;
  return {
    count: Array.isArray(result)
      ? typeof result[0] === 'number'
        ? result[0]
        : result.length
      : result,
  };
}
module.exports = {
  plain,
  value,
  withTransaction,
  createAndFetch,
  updateAndFetch,
  destroyAndFetch,
  saveByKey,
  affected,
};
function defined(input) {
  if (Array.isArray(input))
    return input.filter((v) => v !== undefined).map(defined);
  if (
    !input ||
    typeof input !== 'object' ||
    input instanceof Utils.SequelizeMethod ||
    input instanceof Date ||
    Buffer.isBuffer(input)
  )
    return input;
  return Object.fromEntries(
    Reflect.ownKeys(input)
      .filter((k) => input[k] !== undefined)
      .map((k) => [k, defined(input[k])]),
  );
}
module.exports.defined = defined;
