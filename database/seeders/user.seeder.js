const {
  defined,
  saveByKey,
  withTransaction,
} = require('../../src/database/query-helpers');
const bcrypt = require('bcryptjs');
class UserSeeder {
  static async seed(db) {
    console.log('Seeding Users...');
    const hashedPassword = await bcrypt.hash('Cpcb@2026', 10);
    const adminRole = await db.models.userRole.findOne({
      rejectOnEmpty: true,
      where: defined({ roleName: 'Admin' }),
    });
    await withTransaction(db, async (tx) => {
      const admin = await saveByKey(
        tx.models.user,
        {
          email: 'cpcb.it@gmail.com',
        },
        {
          email: 'cpcb.it@gmail.com',
          mobile: '9651044338',
          fName: 'System',
          lName: 'Administrator',
          userRoleId: adminRole.id,
          password: hashedPassword,
          status: true,
        },
        {},
        {
          transaction: tx.transaction,
        },
      );
      console.log('User Seeded Successfully:', admin.email);
    });
  }
}
module.exports = { UserSeeder };
