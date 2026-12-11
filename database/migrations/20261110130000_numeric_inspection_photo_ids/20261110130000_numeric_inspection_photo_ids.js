const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runSql } = require('../../migration-sql');
module.exports = {
  async up({ context }) {
    await runSql(
      context,
      readFileSync(
        join(__dirname, '20261110130000_numeric_inspection_photo_ids.sql'),
        'utf8',
      ),
    );
  },
  async down() {
    throw new Error(
      'This historical migration is forward-only. Restore a database backup to roll back.',
    );
  },
};
