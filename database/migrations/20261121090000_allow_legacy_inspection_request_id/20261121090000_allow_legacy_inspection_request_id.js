const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runSql } = require('../../migration-sql');

module.exports = {
  async up({ context }) {
    const columns = await context
      .getQueryInterface()
      .describeTable('field_inspections');
    if (columns.client_request_id?.allowNull === false) {
      await runSql(
        context,
        readFileSync(
          join(
            __dirname,
            '20261121090000_allow_legacy_inspection_request_id.sql',
          ),
          'utf8',
        ),
      );
    }
  },
  async down() {
    throw new Error(
      'Legacy request IDs cannot be made required after Express has inserted inspections.',
    );
  },
};
