const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runSql } = require('../../migration-sql');

module.exports = {
  async up({ context }) {
    await runSql(
      context,
      readFileSync(
        join(__dirname, '20261208100000_inspection_media_fields.sql'),
        'utf8',
      ),
    );
  },
  async down({ context }) {
    await context.getQueryInterface().removeColumn(
      'inspection_photos',
      'media_field',
    );
  },
};
