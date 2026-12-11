const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runSql } = require('../../migration-sql');

module.exports = {
  async up({ context }) {
    const [duplicates] = await context.query(
      'SELECT `unit_code`, COUNT(*) AS `total` FROM `field_inspections` GROUP BY `unit_code` HAVING COUNT(*) > 1 LIMIT 10',
    );
    if (duplicates.length) {
      const unitCodes = duplicates.map(({ unit_code }) => unit_code).join(', ');
      throw new Error(
        `Cannot enforce unique inspection unit codes; resolve duplicate unit_code values first: ${unitCodes}`,
      );
    }
    await runSql(
      context,
      readFileSync(
        join(__dirname, '20261209110000_unique_inspection_unit_code.sql'),
        'utf8',
      ),
    );
  },
  async down({ context }) {
    await context
      .getQueryInterface()
      .removeIndex('field_inspections', 'field_inspections_unit_code_unique');
  },
};
