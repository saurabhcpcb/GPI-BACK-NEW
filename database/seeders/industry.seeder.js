const {
  defined,
  plain,
  createAndFetch,
  saveByKey,
  affected,
  withTransaction,
} = require('../../src/database/query-helpers');
const { USER_ROLES } = require('./user-role.seeder');
class IndustrySeeder {
  static async seed(db) {
    return withTransaction(db, async (tx) => {
      const officer = await plain(
        tx.models.user.findOne({
          where: defined({
            email: 'institute.demo@gpi.example',
          }),
          include: [
            {
              association: 'userDetail',
            },
            {
              association: 'userRole',
            },
          ],
          transaction: tx.transaction,
        }),
      );
      if (
        !officer?.userDetail?.instituteId ||
        officer.userRole.roleName !== 'Institute'
      )
        throw new Error(
          'Seed the demo Institute user and institute mapping first: node database/seed-demo.js',
        );
      const instituteId = officer.userDetail.instituteId;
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
      const operationalStatus = await saveByKey(
        tx.models.operationalStatus,
        {
          code: 'OPERATIONAL',
        },
        { code: 'OPERATIONAL', name: 'Operational', status: true },
        {},
        {
          transaction: tx.transaction,
        },
      );
      const tributary = await saveByKey(
        tx.models.tributary,
        {
          name: 'Ganga Main Stem',
        },
        { name: 'Ganga Main Stem', status: true },
        {},
        {
          transaction: tx.transaction,
        },
      );
      const industries = [];
      for (const role of USER_ROLES) {
        const unitCode = `DEMO-GPI-${role.toUpperCase()}-001`;
        await saveByKey(
          tx.models.industry,
          {
            unitCode,
          },
          {
            name: `Demo ${role} Industry, Kanpur Nagar, Uttar Pradesh`,
            unitCode,
            state: String(state.id),
            district: String(district.id),
            regionalOffice: 'Kanpur',
            sectorId: sector.id,
            operationalStatus: operationalStatus.code,
            tributary: tributary.name,
            allocatedInstituteId: instituteId,
            allocatedToId: officer.id,
            status: true,
          },
          {},
          {
            transaction: tx.transaction,
          },
        );
        // Upgrade only these demo records if they have no organization allocation.
        await affected(
          tx.models.industry.update(
            {
              allocatedInstituteId: instituteId,
              allocatedToId: officer.id,
            },
            {
              where: defined({
                unitCode,
                allocatedInstituteId: null,
              }),
              transaction: tx.transaction,
            },
          ),
        );
        const industry = await tx.models.industry.findOne({
          rejectOnEmpty: true,
          transaction: tx.transaction,
          where: defined({ unitCode }),
        });
        industries.push({
          id: industry.id,
          unitCode: industry.unitCode,
          instituteId: industry.allocatedInstituteId,
          allocatedToId: industry.allocatedToId,
        });
      }
      const states = await plain(
        tx.models.state.findAll({
          order: [['id', 'asc']],
          include: [
            {
              association: 'districts',
              separate: true,
              order: [['id', 'asc']],
              limit: 1,
            },
          ],
          transaction: tx.transaction,
        }),
      );
      for (const reportState of states) {
        const reportDistrict = reportState.districts[0];
        for (const status of ['DRAFT', 'SUBMITTED']) {
          const unitCode = `DEMO-GPI-STATE-${reportState.id}-${status}`;
          const industry = await saveByKey(
            tx.models.industry,
            {
              unitCode,
            },
            {
              name: `Demo ${status === 'DRAFT' ? 'Pending' : 'Completed'} Industry, ${reportState.name}`,
              unitCode,
              state: String(reportState.id),
              district: reportDistrict ? String(reportDistrict.id) : '',
              regionalOffice: `Demo RO - ${reportState.name}`,
              sectorId: sector.id,
              operationalStatus: operationalStatus.code,
              allocatedInstituteId: instituteId,
              allocatedToId: officer.id,
            },
            {},
            {
              transaction: tx.transaction,
            },
          );
          if (industry.allocatedInstituteId === instituteId) {
            const existingInspection = await plain(
              tx.models.fieldInspection.findOne({
                where: defined({
                  unitCode,
                }),
                attributes: ['id'],
                transaction: tx.transaction,
              }),
            );
            if (!existingInspection) {
              const submittedAt = status === 'SUBMITTED' ? new Date() : null;
              await createAndFetch(
                tx.models.fieldInspection,
                {
                  unitCode,
                  inspectorId: officer.id,
                  instituteId,
                  status,
                  submittedAt,
                  inspectionDate: submittedAt,
                  sourceSystem: 'DEMO_SEED',
                },
                {
                  transaction: tx.transaction,
                },
              );
            }
          }
          industries.push({
            id: industry.id,
            unitCode,
            instituteId: industry.allocatedInstituteId,
            allocatedToId: industry.allocatedToId,
          });
        }
      }
      return industries;
    });
  }
}
module.exports = { IndustrySeeder };
