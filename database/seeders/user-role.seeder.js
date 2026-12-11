const {
  saveByKey,
  withTransaction,
} = require('../../src/database/query-helpers');
const USER_ROLES = [
  'Admin',
  'CPCB',
  'SPCB',
  'RD',
  'NMCG',
  'Institute',
  'Sector',
];
class UserRoleSeeder {
  static async seed(db) {
    console.log('Seeding User Roles...');
    const roles = USER_ROLES;
    await withTransaction(db, async (tx) => {
      for (const roleName of roles) {
        await saveByKey(
          tx.models.userRole,
          {
            roleName,
          },
          {
            roleName,
            status: true,
          },
          {},
          {
            transaction: tx.transaction,
          },
        );
      }
      console.log(`Seeded ${roles.length} User Roles Successfully.`);
    });
  }
}
module.exports = { USER_ROLES, UserRoleSeeder };
