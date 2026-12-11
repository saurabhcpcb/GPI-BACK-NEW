const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runSql } = require('../../migration-sql');

module.exports = {
  async up({ context }) {
    await runSql(
      context,
      readFileSync(
        join(__dirname, '20261210110000_industry_coordinates.sql'),
        'utf8',
      ),
    );
  },
  async down({ context }) {
    await context.getQueryInterface().removeColumn('industries', 'longitude');
    await context.getQueryInterface().removeColumn('industries', 'latitude');
  },
};
