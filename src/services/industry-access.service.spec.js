const { Op } = require('sequelize');
const { ForbiddenException } = require('../common/errors');
const { IndustryAccessService } = require('./industry-access.service');

describe('Industry and activity visibility', () => {
  let models;
  let access;
  const user = (role, detail = {}) => ({
    status: true,
    userRole: { roleName: role, status: true },
    userDetail: detail,
  });
  beforeEach(() => {
    models = {
      user: { findOne: jest.fn() },
      userDetail: { findOne: jest.fn() },
      institute: { findOne: jest.fn().mockResolvedValue({ status: true }) },
      spcb: { findOne: jest.fn() },
      state: { findOne: jest.fn() },
    };
    models.industry = {
      findAll: jest.fn().mockResolvedValue([{ unitCode: 'TEST' }]),
    };
    access = new IndustryAccessService({ models });
  });
  it('gives two officers under IIT Delhi the same industry scope and excludes another institute', async () => {
    models.user.findOne.mockImplementation(async ({ where }) =>
      user('Institute', { instituteId: where.id === 3 ? 99 : 42 }),
    );
    const officerA = await access.industries(1);
    const officerB = await access.industries(2);
    const otherInstitute = await access.industries(3);
    expect(officerA).toEqual({ allocatedInstituteId: 42 });
    expect(officerB).toEqual(officerA);
    expect(otherInstitute).toEqual({ allocatedInstituteId: 99 });
    expect(officerA).not.toHaveProperty('allocatedToId');
  });
  it.each(['Admin', 'CPCB'])(
    '%s sees all industries and inspection activities',
    async (role) => {
      models.user.findOne.mockResolvedValue(user(role));
      await expect(access.industries(1)).resolves.toEqual({});
      await expect(access.inspections(1)).resolves.toEqual({});
      await expect(access.requireManager(1)).resolves.toBeDefined();
      await expect(access.requireInstitute(1)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    },
  );
  it('shares allocated industries and retained inspection history across an institute', async () => {
    models.user.findOne.mockResolvedValue(
      user('Institute', { instituteId: 42 }),
    );
    await expect(access.industries(1)).resolves.toEqual({
      allocatedInstituteId: 42,
    });
    await expect(access.inspections(1)).resolves.toEqual({
      [Op.or]: [
        { instituteId: 42 },
        { instituteId: null, unitCode: { [Op.in]: ['TEST'] } },
      ],
    });
    await expect(access.requireManager(1)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
  it('restricts State/SPCB to its state, accepting stored names or IDs', async () => {
    models.user.findOne.mockResolvedValue(
      user('SPCB', { spcbId: 4, state: 'Other state' }),
    );
    models.spcb.findOne.mockResolvedValue({ state: '2' });
    models.state.findOne.mockResolvedValue({ id: 2, name: 'Uttar Pradesh' });
    const scope = { state: { [Op.in]: ['2', 'Uttar Pradesh'] } };
    await expect(access.industries(1)).resolves.toEqual(scope);
    await expect(access.inspections(1)).resolves.toEqual({
      unitCode: { [Op.in]: ['TEST'] },
    });
    expect(models.state.findOne).toHaveBeenCalledWith({
      where: { id: { [Op.in]: [2] } },
      transaction: undefined,
    });
  });
  it('restricts Sector users to their sector, independent of officer allocation', async () => {
    models.user.findOne.mockResolvedValue(user('Sector', { sectorId: 11 }));
    await expect(access.industries(1)).resolves.toEqual({ sectorId: 11 });
    await expect(access.inspections(1)).resolves.toEqual({
      unitCode: { [Op.in]: ['TEST'] },
    });
    await expect(access.requireInstitute(1)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
  it.each(['RO', 'RD'])(
    'scopes %s inspection counts by the mapped office',
    async (role) => {
      models.user.findOne.mockResolvedValue(user(role));
      models.userDetail.findOne.mockResolvedValue({
        regionalOffice: ' Kanpur ',
      });
      await expect(access.inspectionCountsScope(1)).resolves.toEqual({
        industry: { regionalOffice: 'Kanpur' },
        inspection: {},
      });
      models.userDetail.findOne.mockResolvedValue(null);
      await expect(access.inspectionCountsScope(1)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    },
  );
  it.each(['Institute', 'SPCB', 'Sector', 'RD', 'NMCG'])(
    'denies unmapped or unspecified %s visibility',
    async (role) => {
      models.user.findOne.mockResolvedValue(user(role));
      await expect(access.industries(1)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    },
  );
  it('denies inactive users and roles', async () => {
    models.user.findOne.mockResolvedValue({
      ...user('Admin'),
      status: false,
    });
    await expect(access.industries(1)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    models.user.findOne.mockResolvedValue({
      ...user('Admin'),
      userRole: { roleName: 'Admin', status: false },
    });
    await expect(access.industries(1)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
  it('does not grant Institute permissions to an inactive institute', async () => {
    models.user.findOne.mockResolvedValue(
      user('Institute', { instituteId: 42 }),
    );
    models.institute.findOne.mockResolvedValue({ status: false });
    await expect(access.requireInstitute(1)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
