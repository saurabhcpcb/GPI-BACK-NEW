const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runSql } = require('../../migration-sql');

module.exports = {
  async up({ context }) {
    await runSql(
      context,
      readFileSync(
        join(
          __dirname,
          '20261209100000_inspection_bypass_cooperative_fields.sql',
        ),
        'utf8',
      ),
    );
  },
  async down({ context }) {
    const queryInterface = context.getQueryInterface();
    for (const column of [
      'bypass_sample',
      'bypass_address',
      'cooperative_observed',
      'cooperative_details',
      'bypass_latitude',
      'bypass_longitude',
    ]) {
      await queryInterface.removeColumn('field_inspections', column);
    }
  },
};
