const { withTransaction } = require('../../src/database/query-helpers');
const {
  inspectionLookups,
} = require('../../src/modules/inspections/inspection-lookups');

async function seedInspectionLookups(db) {
  await withTransaction(db, async (tx) => {
    for (const [category, entries] of Object.entries(inspectionLookups)) {
      for (const [code, name] of Object.entries(entries)) {
        await tx.models.inspectionLookup.findOrCreate({
          where: { category, code },
          defaults: { name, status: true },
          transaction: tx.transaction,
        });
      }
    }
  });
}

module.exports = { seedInspectionLookups };
