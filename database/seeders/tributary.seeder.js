const {
  saveByKey,
  withTransaction,
} = require('../../src/database/query-helpers');
class TributarySeeder {
  static async seed(db) {
    console.log('Seeding Tributaries (River Basin)...');
    const tributaries = [
      'Ganga Main Stem',
      'Yamuna',
      'Ramganga',
      'Kali East',
      'Ghaghra',
      'Gandak',
      'Kosi',
      'Sone',
      'Damodar',
      'Chambal',
      'Betiwa',
      'Ken',
      'Hindan',
    ];
    await withTransaction(db, async (tx) => {
      for (const name of tributaries) {
        await saveByKey(
          tx.models.tributary,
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
      console.log(`Seeded ${tributaries.length} Tributaries successfully.`);
    });
  }
}
module.exports = { TributarySeeder };
