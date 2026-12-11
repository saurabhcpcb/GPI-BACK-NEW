const {
  defined,
  plain,
  createAndFetch,
  saveByKey,
  withTransaction,
} = require('../../src/database/query-helpers');
const bcrypt = require('bcryptjs');
const { USER_ROLES } = require('./user-role.seeder');
class DemoUserSeeder {
  static async seed(db, password) {
    if (!password || password.length < 8) {
      throw new Error(
        'Set DEMO_USER_PASSWORD to a password of at least 8 characters',
      );
    }
    const passwordHash = await bcrypt.hash(password, 10);
    return withTransaction(db, async (tx) => {
      const state = await saveByKey(
        tx.models.state,
        {
          name: 'Uttar Pradesh',
        },
        { name: 'Uttar Pradesh', code: 'UP' },
        {},
        {
          transaction: tx.transaction,
        },
      );
      const district =
        (await plain(
          tx.models.district.findOne({
            where: defined({
              stateId: state.id,
              name: 'Kanpur Nagar',
            }),
            transaction: tx.transaction,
          }),
        )) ??
        (await createAndFetch(
          tx.models.district,
          { stateId: state.id, name: 'Kanpur Nagar' },
          {
            transaction: tx.transaction,
          },
        ));
      const location = {
        state: String(state.id),
        district: String(district.id),
        address: 'Demo Office, Kanpur Nagar, Uttar Pradesh',
        pincode: '208001',
      };
      const institute =
        (await plain(
          tx.models.institute.findOne({
            where: defined({
              email: 'institute.office@gpi.example',
            }),
            transaction: tx.transaction,
          }),
        )) ??
        (await createAndFetch(
          tx.models.institute,
          {
            ...location,
            name: 'Demo Inspection Institute',
            email: 'institute.office@gpi.example',
            status: true,
          },
          {
            transaction: tx.transaction,
          },
        ));
      const spcb =
        (await plain(
          tx.models.spcb.findOne({
            where: defined({
              email: 'spcb.office@gpi.example',
            }),
            transaction: tx.transaction,
          }),
        )) ??
        (await createAndFetch(
          tx.models.spcb,
          {
            name: 'Demo SPCB',
            email: 'spcb.office@gpi.example',
            address: location.address,
            state: location.state,
            contactNo: '9000000100',
            status: true,
          },
          {
            transaction: tx.transaction,
          },
        ));
      const sector = await saveByKey(
        tx.models.sector,
        {
          name: 'Demo Inspection Sector',
        },
        { name: 'Demo Inspection Sector', status: true },
        {},
        {
          transaction: tx.transaction,
        },
      );
      const accounts = [];
      for (const [index, roleName] of USER_ROLES.entries()) {
        const role = await saveByKey(
          tx.models.userRole,
          {
            roleName,
          },
          { roleName, status: true },
          {},
          {
            transaction: tx.transaction,
          },
        );
        const email = `${roleName.toLowerCase()}.demo@gpi.example`;
        // Never reset a previously seeded user's password, role or profile on rerun.
        const user = await saveByKey(
          tx.models.user,
          {
            email,
          },
          {
            email,
            mobile: String(9000000001 + index),
            fName: 'Demo',
            lName: roleName,
            userRoleId: role.id,
            password: passwordHash,
            status: true,
          },
          {},
          {
            transaction: tx.transaction,
          },
        );
        await saveByKey(
          tx.models.userDetail,
          {
            userId: user.id,
          },
          {
            userId: user.id,
            ...location,
            designation: `${roleName} Demo Officer`,
            instituteId: roleName === 'Institute' ? institute.id : null,
            instituteName: roleName === 'Institute' ? institute.name : null,
            spcbId: roleName === 'SPCB' ? spcb.id : null,
            sectorId: roleName === 'Sector' ? sector.id : null,
          },
          {},
          {
            transaction: tx.transaction,
          },
        );
        accounts.push({ role: roleName, email, id: user.id });
      }
      return accounts;
    });
  }
}
module.exports = { DemoUserSeeder };
