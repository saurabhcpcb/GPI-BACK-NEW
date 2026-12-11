require('dotenv/config');
const { createContext } = require('./connection');
const { UserRoleSeeder } = require('./seeders/user-role.seeder');
const { UserSeeder } = require('./seeders/user.seeder');
const { UserDetailSeeder } = require('./seeders/user-detail.seeder');
const { StateSeeder } = require('./seeders/state.seeder');
const { TributarySeeder } = require('./seeders/tributary.seeder');
const {
  OperationalStatusSeeder,
} = require('./seeders/operational-status.seeder');
const { SectorSeeder } = require('./seeders/sector.seeder');
const { seedInspectionLookups } = require('./seeders/inspection-lookup.seeder');
const db = createContext();
async function main() {
  console.log('--- Starting Database Seeding ---');
  await UserRoleSeeder.seed(db);
  await UserSeeder.seed(db);
  await UserDetailSeeder.seed(db);
  await StateSeeder.seed(db);
  await TributarySeeder.seed(db);
  await OperationalStatusSeeder.seed(db);
  await SectorSeeder.seed(db);
  await seedInspectionLookups(db);
  console.log('--- Database Seeding Completed Successfully ---');
}
main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.sequelize.close();
  });
