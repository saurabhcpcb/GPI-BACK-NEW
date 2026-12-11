const { BadRequestException } = require('../../../common/errors');
const { IndustryService } = require('./industry.service');

describe('Institute industry allocation', () => {
  let models;
  let service;
  beforeEach(() => {
    models = {
      industry: {
        findOne: jest.fn().mockResolvedValue({ id: 1 }),
        update: jest.fn(),
      },
      user: { findOne: jest.fn() },
      institute: { findOne: jest.fn().mockResolvedValue({ status: true }) },
    };
    const db = {
      models,
      sequelize: { transaction: (_options, callback) => callback({}) },
    };
    models.database = db;
    service = new IndustryService(models.database, { log: jest.fn() }, {});
  });
  it('allocates an industry to an institute without requiring an individual officer', async () => {
    await service.update(1, { allocatedInstituteId: 42 });
    expect(models.industry.update).toHaveBeenCalledWith(
      { allocatedInstituteId: 42, allocatedToId: null },
      expect.any(Object),
    );
  });
  it('derives the institute when assigning a valid institute officer', async () => {
    models.user.findOne.mockResolvedValue({
      status: true,
      userRole: { roleName: 'Institute', status: true },
      userDetail: { instituteId: 42 },
    });
    await service.update(1, { allocatedToId: 7 });
    expect(models.industry.update).toHaveBeenCalledWith(
      { allocatedInstituteId: 42, allocatedToId: 7 },
      expect.any(Object),
    );
  });
  it('rejects an officer who belongs to another institute', async () => {
    models.user.findOne.mockResolvedValue({
      status: true,
      userRole: { roleName: 'Institute', status: true },
      userDetail: { instituteId: 99 },
    });
    await expect(
      service.update(1, { allocatedInstituteId: 42, allocatedToId: 7 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(models.industry.update).not.toHaveBeenCalled();
  });
  it('rejects allocation to an Admin as an inspection officer', async () => {
    models.user.findOne.mockResolvedValue({
      status: true,
      userRole: { roleName: 'Admin', status: true },
      userDetail: { instituteId: 42 },
    });
    await expect(
      service.update(1, { allocatedToId: 7 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it('rejects an inactive institute', async () => {
    models.institute.findOne.mockResolvedValue({ status: false });
    await expect(
      service.update(1, { allocatedInstituteId: 42 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
