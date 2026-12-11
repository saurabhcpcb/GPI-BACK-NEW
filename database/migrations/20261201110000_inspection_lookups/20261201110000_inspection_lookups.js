const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runSql } = require('../../migration-sql');

module.exports = {
  async up({ context }) {
    await runSql(
      context,
      readFileSync(
        join(__dirname, '20261201110000_inspection_lookups.sql'),
        'utf8',
      ),
    );
  },
  async down({ context }) {
    await context.getQueryInterface().dropTable('inspection_lookups');
  },
};
