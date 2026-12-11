require('dotenv/config');
const { createContext } = require('./connection');
const { IndustrySeeder } = require('./seeders/industry.seeder');
const db = createContext();
async function main() {
  console.table(await IndustrySeeder.seed(db));
  console.log('Demo industries seeded. Existing allocations were preserved.');
}
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.sequelize.close();
  });
