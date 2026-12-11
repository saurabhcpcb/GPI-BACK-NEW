const {
  saveByKey,
  withTransaction,
} = require('../../src/database/query-helpers');
class OperationalStatusSeeder {
  static async seed(db) {
    console.log('Seeding Operational Statuses...');
    const statuses = [
      { code: 'OPERATIONAL', name: 'Operational' },
      { code: 'NON_OPERATIONAL', name: 'Non-Operational' },
      { code: 'TEMPORARILY_CLOSED', name: 'Temporarily Closed' },
      { code: 'PERMANENTLY_CLOSED', name: 'Permanently Closed' },
    ];
    await withTransaction(db, async (tx) => {
      for (const item of statuses) {
        await saveByKey(
          tx.models.operationalStatus,
          {
            code: item.code,
          },
          {
            code: item.code,
            name: item.name,
            status: true,
          },
          { name: item.name, status: true },
          {
            transaction: tx.transaction,
          },
        );
      }
      console.log(
        `Seeded ${statuses.length} Operational Statuses successfully.`,
      );
    });
  }
}
module.exports = { OperationalStatusSeeder };
