const {
  saveByKey,
  withTransaction,
} = require('../../src/database/query-helpers');
class SectorSeeder {
  static async seed(db) {
    console.log('Seeding Sectors...');
    const sectors = [
      'Pulp & Paper',
      'Distillery',
      'Tannery',
      'Sugar',
      'Textile',
      'Chemical',
      'Pharmaceutical',
      'Food & Dairy',
      'Slaughter House',
      'Thermal Power Plant',
    ];
    await withTransaction(db, async (tx) => {
      for (const name of sectors) {
        await saveByKey(
          tx.models.sector,
          {
            name,
          },
          {
            name,
            status: true,
          },
          { status: true },
          {
            transaction: tx.transaction,
          },
        );
      }
      console.log(`Seeded ${sectors.length} Sectors successfully.`);
    });
  }
}
module.exports = { SectorSeeder };
