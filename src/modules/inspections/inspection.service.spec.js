const { Op } = require('sequelize');
jest.mock('fs/promises', () => ({
  mkdir: jest.fn().mockResolvedValue(undefined),
  writeFile: jest.fn().mockResolvedValue(undefined),
  unlink: jest.fn().mockResolvedValue(undefined),
  readFile: jest.fn(),
}));
const {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} = require('../../common/errors');
const { InspectionService } = require('./inspection.service');
const { InspectionListDto } = require('./inspection.dto');
const { unlink } = require('fs/promises');

describe('Mobile inspections', () => {
  let models;
  let service;
  let access;
  beforeEach(() => {
    jest.clearAllMocks();
    models = {
      fieldInspection: {
        findOne: jest.fn(),
        findByPk: jest.fn().mockResolvedValue({ id: 1 }),
        create: jest.fn().mockResolvedValue({ get: () => 1 }),
        primaryKeyAttribute: 'id',
        update: jest.fn(),
      },
      industry: { findOne: jest.fn(), findAll: jest.fn() },
      state: { findAll: jest.fn().mockResolvedValue([]) },
      district: { findAll: jest.fn().mockResolvedValue([]) },
    };
    access = {
      industries: jest.fn().mockResolvedValue({}),
      inspections: jest.fn().mockResolvedValue({ instituteId: 12 }),
      requireInstitute: jest.fn().mockResolvedValue(12),
    };
    const db = {
      models,
      sequelize: { transaction: (_options, callback) => callback({}) },
    };
    models.database = db;
    service = new InspectionService(models.database, access);
  });
  it('resolves geography IDs and sector names for the mobile list', async () => {
    models.industry.findAll.mockResolvedValue([
      {
        id: 3,
        state: '2',
        district: '56',
        sectorId: 11,
        sector: { name: 'Demo Inspection Sector' },
      },
    ]);
    models.state.findAll.mockResolvedValue([{ id: 2, name: 'Uttar Pradesh' }]);
    models.district.findAll.mockResolvedValue([
      { id: 56, name: 'Kanpur Nagar' },
    ]);
    await expect(service.assigned(7, new InspectionListDto())).resolves.toEqual(
      [
        {
          id: 3,
          stateId: 2,
          state: 'Uttar Pradesh',
          districtId: 56,
          district: 'Kanpur Nagar',
          sectorId: 11,
          sectorName: 'Demo Inspection Sector',
          allocatedToName: null,
          allocatedInstituteName: null,
        },
      ],
    );
  });
  it('preserves legacy geography names and returns null for missing numeric masters', async () => {
    models.industry.findAll.mockResolvedValue([
      {
        state: 'Uttar Pradesh',
        district: 'Kanpur Nagar',
        sectorId: 11,
        sector: null,
      },
      { state: '999', district: '999', sectorId: 11, sector: null },
    ]);
    const result = await service.assigned(7, new InspectionListDto());
    expect(result[0]).toMatchObject({
      state: 'Uttar Pradesh',
      district: 'Kanpur Nagar',
      stateId: null,
      districtId: null,
    });
    expect(result[1]).toMatchObject({
      state: null,
      district: null,
      stateId: 999,
      districtId: 999,
      sectorName: null,
    });
  });
  it('shows all industries to Admin regardless of allocation or active status', async () => {
    models.industry.findAll.mockResolvedValue([]);
    await service.assigned(7, new InspectionListDto());
    expect(models.industry.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} }),
    );
  });
  it('uses the central policy for industry visibility', async () => {
    access.industries.mockResolvedValue({ sectorId: 9 });
    models.industry.findAll.mockResolvedValue([]);
    await service.assigned(7, new InspectionListDto());
    expect(models.industry.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ where: { sectorId: 9 } }),
    );
  });
  it('rejects an upload with a fake image signature', async () => {
    models.fieldInspection.findOne.mockResolvedValue({ status: 'DRAFT' });
    await expect(
      service.upload(7, 1, [
        {
          buffer: Buffer.from('not an image'),
          size: 12,
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it('enforces the five-photo cap inside the transaction and removes the staged file', async () => {
    models.fieldInspection.findOne.mockResolvedValue({
      status: 'DRAFT',
      instituteId: 12,
    });
    const tx = {
      fieldInspection: {
        update: jest.fn().mockResolvedValue([1]),
      },
      inspectionPhoto: {
        findByPk: jest.fn().mockImplementation(async (id) => ({ id })),
        primaryKeyAttribute: 'id',
        findByPk: jest.fn().mockImplementation(async (id) => ({ id })),
        primaryKeyAttribute: 'id',
        count: jest.fn().mockResolvedValue(5),
        create: jest.fn(),
      },
    };
    Object.assign(models, tx);
    models.fieldInspection.findOne = jest
      .fn()
      .mockResolvedValue({ status: 'DRAFT', instituteId: 12 });
    await expect(
      service.upload(7, 1, [
        {
          buffer: Buffer.from([255, 216, 255]),
          size: 3,
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.inspectionPhoto.create).not.toHaveBeenCalled();
    expect(unlink).toHaveBeenCalledTimes(1);
  });
  it('uploads five photos in one transaction and returns their IDs', async () => {
    models.fieldInspection.findOne.mockResolvedValue({
      status: 'DRAFT',
      instituteId: 12,
    });
    const photo = { buffer: Buffer.from([255, 216, 255]), size: 3 };
    const tx = {
      fieldInspection: {
        update: jest.fn().mockResolvedValue([1]),
      },
      inspectionPhoto: {
        findByPk: jest.fn().mockImplementation(async (id) => ({ id })),
        primaryKeyAttribute: 'id',
        count: jest.fn().mockResolvedValue(0),
        create: jest
          .fn()
          .mockResolvedValueOnce({ get: () => 1 })
          .mockResolvedValueOnce({ get: () => 2 })
          .mockResolvedValueOnce({ get: () => 3 })
          .mockResolvedValueOnce({ get: () => 4 })
          .mockResolvedValueOnce({ get: () => 5 }),
      },
    };
    Object.assign(models, tx);
    models.fieldInspection.findOne = jest
      .fn()
      .mockResolvedValue({ status: 'DRAFT', instituteId: 12 });
    models.database.sequelize.transaction = jest.fn((_options, callback) =>
      callback({}),
    );
    await expect(service.upload(7, 1, Array(5).fill(photo))).resolves.toEqual(
      [1, 2, 3, 4, 5].map((id) => ({ id })),
    );
    expect(models.database.sequelize.transaction).toHaveBeenCalledTimes(1);
    expect(tx.fieldInspection.update).toHaveBeenCalledTimes(1);
    expect(tx.inspectionPhoto.create).toHaveBeenCalledTimes(5);
  });
  it('records the institute and the actual submitting officer when creating a draft', async () => {
    models.industry.findOne.mockResolvedValue({
      status: true,
      allocatedInstituteId: 12,
      allocatedToId: 99,
      unitCode: 'GPI-1',
      name: 'Industry',
    });
    await service.create(7, { unit_code: 'GPI-1' });
    expect(models.fieldInspection.create).toHaveBeenCalledWith(
      expect.objectContaining({ instituteId: 12, inspectorId: 7 }),
      expect.any(Object),
    );
  });
  it('does not allow a read-only role to submit or edit even if it can view the inspection', async () => {
    access.requireInstitute.mockRejectedValue(new ForbiddenException());
    await expect(service.submit(7, 1, 2)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(service.update(7, 1, { version: 2 })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(models.fieldInspection.update).not.toHaveBeenCalled();
  });
  it('rejects creation for an industry assigned to someone else', async () => {
    models.industry.findOne.mockResolvedValue({
      status: true,
      allocatedInstituteId: 99,
    });
    await expect(
      service.create(7, { unit_code: 'GPI-1' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('scopes inspection reads to the authenticated owner', async () => {
    models.fieldInspection.findOne.mockResolvedValue(null);
    await expect(service.get(7, 2)).rejects.toBeInstanceOf(NotFoundException);
    expect(models.fieldInspection.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { [Op.and]: [{ id: 2 }, { instituteId: 12 }] },
      }),
    );
  });
  it('requires bypass details when bypass is observed', async () => {
    models.fieldInspection.findOne.mockResolvedValue({
      version: 2,
      bypassObserved: true,
    });
    await expect(service.submit(7, 1, 2)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(models.fieldInspection.update).not.toHaveBeenCalled();
  });
  it('requires evidence before submission', async () => {
    models.fieldInspection.findOne.mockResolvedValue({
      version: 2,
      photos: [],
    });
    await expect(service.submit(7, 1, 2)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
  it('accepts zero production and coordinates and false bypass', async () => {
    models.fieldInspection.findOne.mockResolvedValue({
      instituteId: 12,
      version: 2,
      inspectionDate: new Date('2025-01-01'),
      unitStatus: 'FUNCTIONAL',
      etpStatus: 'FUNCTIONAL',
      productionUnit: 'TPD',
      productionValue: 0,
      bypassObserved: false,
      latitude: 0,
      longitude: 0,
      gpsAccuracyMeters: 5,
      locationCapturedAt: new Date('2025-01-01'),
      photos: [{ id: 1 }],
    });
    models.fieldInspection.update.mockResolvedValue([1]);
    await service.submit(7, 1, 2);
    expect(models.fieldInspection.update).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        where: { id: 1, instituteId: 12, status: 'DRAFT', version: 2 },
      }),
    );
  });
  it('rejects a simultaneous photo or draft change during submission', async () => {
    models.fieldInspection.findOne.mockResolvedValue({
      instituteId: 12,
      version: 2,
      inspectionDate: new Date('2025-01-01'),
      unitStatus: 'FUNCTIONAL',
      etpStatus: 'FUNCTIONAL',
      productionUnit: 'TPD',
      productionValue: 0,
      bypassObserved: false,
      latitude: 0,
      longitude: 0,
      gpsAccuracyMeters: 5,
      locationCapturedAt: new Date('2025-01-01'),
      photos: [{ id: 1 }],
    });
    models.fieldInspection.update.mockResolvedValue([0]);
    await expect(service.submit(7, 1, 2)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
  it('does not edit an already submitted inspection', async () => {
    models.fieldInspection.findOne.mockResolvedValue({
      instituteId: 12,
      status: 'SUBMITTED',
    });
    models.fieldInspection.update.mockResolvedValue([0]);
    await expect(
      service.update(7, 1, {
        version: 2,
        specific_observation: 'changed',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(models.fieldInspection.update.mock.calls[0][1].where.status).toBe(
      'DRAFT',
    );
  });
});
