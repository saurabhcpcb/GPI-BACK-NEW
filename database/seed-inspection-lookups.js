require('dotenv/config');
const { createContext } = require('./connection');
const { seedInspectionLookups } = require('./seeders/inspection-lookup.seeder');

async function main() {
  const db = createContext();
  try {
    await seedInspectionLookups(db);
    console.log('Inspection lookups seeded.');
  } finally {
    await db.sequelize.close();
  }
}

main().catch((error) => {
  console.error(
    'Inspection lookup seeding failed:',
    error.original?.code || error.name,
  );
  process.exitCode = 1;
});
