require('dotenv/config');
const { createContext } = require('./connection');
const { DemoUserSeeder } = require('./seeders/demo-user.seeder');
const { IndustrySeeder } = require('./seeders/industry.seeder');
const { withTransaction } = require('../src/database/query-helpers');

async function main() {
  const url = process.env.UAT_DATABASE_URL;
  const password = process.env.DEMO_USER_PASSWORD;
  if (!url || !password || password.length < 8) {
    console.error(
      'Set UAT_DATABASE_URL and DEMO_USER_PASSWORD (at least 8 characters).',
    );
    process.exitCode = 1;
    return;
  }

  const db = createContext(url);
  try {
    const { accounts, industries } = await withTransaction(db, async (tx) => {
      const accounts = await DemoUserSeeder.seed(tx, password);
      const industries = await IndustrySeeder.seed(tx);
      return { accounts, industries };
    });
    console.table(accounts);
    console.table(industries);
  } finally {
    await db.sequelize.close();
  }
}

main().catch((error) => {
  console.error('UAT demo seeding failed:', error.original?.code || error.name);
  process.exitCode = 1;
});
