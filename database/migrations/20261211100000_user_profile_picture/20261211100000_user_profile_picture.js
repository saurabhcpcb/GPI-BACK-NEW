const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runSql } = require('../../migration-sql');

module.exports = {
  async up({ context }) {
    await runSql(
      context,
      readFileSync(
        join(__dirname, '20261211100000_user_profile_picture.sql'),
        'utf8',
      ),
    );
  },
  async down({ context }) {
    await context.getQueryInterface().removeColumn('users', 'profile_picture');
  },
};
