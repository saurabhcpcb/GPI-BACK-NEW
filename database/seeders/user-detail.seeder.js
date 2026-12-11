const {
  defined,
  plain,
  saveByKey,
  withTransaction,
} = require('../../src/database/query-helpers');
class UserDetailSeeder {
  static async seed(db) {
    console.log('Seeding User Details...');
    await withTransaction(db, async (tx) => {
      const adminUser = await plain(
        tx.models.user.findOne({
          where: defined({
            email: 'cpcb.it@gmail.com',
          }),
          transaction: tx.transaction,
        }),
      );
      if (adminUser) {
        const userDetail = await saveByKey(
          tx.models.userDetail,
          {
            userId: adminUser.id,
          },
          {
            userId: adminUser.id,
            address: 'CPCB, New Delhi',
            state: '9',
            district: '120',
            createdBy: adminUser.id,
          },
          {},
          {
            transaction: tx.transaction,
          },
        );
        console.log(
          'User Details Seeded Successfully for User ID:',
          userDetail.userId,
        );
      }
    });
  }
}
module.exports = { UserDetailSeeder };
