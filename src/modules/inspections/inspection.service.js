const { Op, col, fn, literal, where: sqlWhere } = require('sequelize');
const {
  defined,
  plain,
  createAndFetch,
  affected,
  withTransaction,
} = require('../../database/query-helpers');
const {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ValidationException,
} = require('../../common/errors');
const { randomUUID } = require('crypto');
const { mkdir, readFile, unlink, writeFile } = require('fs/promises');
const { basename, resolve } = require('path');
const {
  listIndustryDetails,
  resolveIndustryLocations,
} = require('../../services/industry-list-query');
const photosInclude = {
  association: 'photos',
  separate: true,
  attributes: ['id', 'mimeType', 'mediaField', 'size', 'createdAt'],
};
const include = [
  {
    association: 'industry',
    attributes: ['name', 'unitCode'],
  },
  photosInclude,
];
const includeIndustryDetails = [
  {
    association: 'industry',
    attributes: ['name', 'unitCode', 'state', 'district', 'operationalStatus'],
    include: [{ association: 'sector', attributes: ['name'] }],
  },
  photosInclude,
];

async function addIndustryDetails(db, items) {
  const industries = await resolveIndustryLocations(
    db,
    items.map(({ industry }) => industry).filter(Boolean),
  );
  const detailsByUnitCode = new Map(
    industries.map(
      ({ unitCode, name, sector, state, district, operationalStatus }) => [
        unitCode,
        {
          unitCode,
          name,
          sector: sector?.name ?? null,
          operationalStatus,
          address: [district, state].filter(Boolean).join(', ') || null,
        },
      ],
    ),
  );
  for (const item of items) {
    if (item.industry)
      item.industry = detailsByUnitCode.get(item.industry.unitCode);
  }
}

async function addStatusNames(db, items) {
  const unitCodes = [
    ...new Set(items.map(({ unitStatus }) => unitStatus).filter(Boolean)),
  ];
  const etpCodes = [
    ...new Set(items.map(({ etpStatus }) => etpStatus).filter(Boolean)),
  ];
  if (!unitCodes.length && !etpCodes.length) {
    for (const item of items) {
      item.unitStatusName = null;
      item.etpStatusName = null;
    }
    return;
  }
  const lookups = await plain(
    db.models.inspectionLookup.findAll({
      where: {
        [Op.or]: [
          ...(unitCodes.length
            ? [{ category: 'functional_status', code: { [Op.in]: unitCodes } }]
            : []),
          ...(etpCodes.length
            ? [{ category: 'etp_status', code: { [Op.in]: etpCodes } }]
            : []),
        ],
      },
      attributes: ['category', 'code', 'name'],
      transaction: db.transaction,
    }),
  );
  const unitNames = new Map(
    lookups
      .filter(({ category }) => category === 'functional_status')
      .map(({ code, name }) => [code, name]),
  );
  const etpNames = new Map(
    lookups
      .filter(({ category }) => category === 'etp_status')
      .map(({ code, name }) => [code, name]),
  );
  for (const item of items) {
    item.unitStatusName = item.unitStatus
      ? (unitNames.get(item.unitStatus) ?? null)
      : null;
    item.etpStatusName = item.etpStatus
      ? (etpNames.get(item.etpStatus) ?? null)
      : null;
  }
}

function submissionErrors(record, photos = record.photos ?? []) {
  const errors = {};
  const requireValue = (dbField, apiField) => {
    if (record[dbField] === null || record[dbField] === undefined)
      errors[apiField] = `${apiField} is required to submit`;
  };
  for (const [dbField, apiField] of [
    ['inspectionDate', 'inspection_date'],
    ['unitStatus', 'unit_status'],
    ['etpStatus', 'etp_status'],
    ['productionUnit', 'production_unit'],
    ['productionValue', 'production_value'],
    ['bypassObserved', 'bypass_observed'],
    ['cooperativeObserved', 'cooperative_observed'],
    ['latitude', 'latitude'],
    ['longitude', 'longitude'],
    ['gpsAccuracyMeters', 'gps_accuracy_meters'],
    ['locationCapturedAt', 'location_captured_at'],
  ])
    requireValue(dbField, apiField);
  if (record.productionUnit === 'OTHER' && !record.productionUnitOther?.trim())
    errors.production_unit_other = 'Specify the production unit';
  if (record.bypassObserved === true) {
    for (const [dbField, apiField] of [
      ['bypassDetails', 'bypass_details'],
      ['bypassSample', 'bypass_sample'],
      ['bypassAddress', 'bypass_address'],
      ['bypassLatitude', 'bypass_latitude'],
      ['bypassLongitude', 'bypass_longitude'],
    ])
      requireValue(dbField, apiField);
    if (!record.bypassDetails?.trim())
      errors.bypass_details =
        'bypass_details is required when bypass_observed is true';
    if (!record.bypassAddress?.trim())
      errors.bypass_address =
        'bypass_address is required when bypass_observed is true';
  }
  if (record.cooperativeObserved === true) {
    for (const [dbField, apiField] of [
      ['cooperativeDetails', 'cooperative_details'],
      ['specificObservation', 'specific_observation'],
    ])
      requireValue(dbField, apiField);
    if (!record.cooperativeDetails?.trim())
      errors.cooperative_details =
        'cooperative_details is required when cooperative_observed is true';
    if (!record.specificObservation?.trim())
      errors.specific_observation =
        'specific_observation is required when cooperative_observed is true';
  }
  if (
    !photos.some((photo) => (photo.mediaField ?? 'photo') === 'photo')
  )
    errors.photos = 'At least one evidence photo is required';
  const now = new Date();
  if (record.inspectionDate && record.inspectionDate > now)
    errors.inspection_date = 'inspection_date cannot be in the future';
  if (record.locationCapturedAt && record.locationCapturedAt > now)
    errors.location_captured_at =
      'location_captured_at cannot be in the future';
  return errors;
}

class InspectionService {
  db;
  access;
  storageRoots = {
    photo: resolve(process.env.INSPECTION_UPLOAD_DIR || 'uploads/mobile/inspections'),
    bypass_media: resolve(
      process.env.BYPASS_MEDIA_UPLOAD_DIR || 'uploads/mobile/bypassMedia',
    ),
    cooprational_media: resolve(
      process.env.COOPRATIONAL_MEDIA_UPLOAD_DIR ||
        'uploads/mobile/cooprationalMedia',
    ),
  };
  constructor(db, access) {
    this.db = db;
    this.access = access;
  }
  fields(dto) {
    return {
      inspectionDate: dto.inspection_date
        ? new Date(dto.inspection_date)
        : dto.inspection_date,
      unitStatus: dto.unit_status,
      etpStatus: dto.etp_status,
      productionUnit: dto.production_unit,
      productionUnitOther: dto.production_unit_other,
      productionValue: dto.production_value,
      bypassObserved: dto.bypass_observed,
      bypassDetails: dto.bypass_details,
      bypassSample: dto.bypass_sample,
      bypassAddress: dto.bypass_address,
      cooperativeObserved: dto.cooperative_observed,
      cooperativeDetails: dto.cooperative_details,
      specificObservation: dto.specific_observation,
      latitude: dto.latitude,
      longitude: dto.longitude,
      bypassLatitude: dto.bypass_latitude,
      bypassLongitude: dto.bypass_longitude,
      gpsAccuracyMeters: dto.gps_accuracy_meters,
      locationCapturedAt: dto.location_captured_at
        ? new Date(dto.location_captured_at)
        : dto.location_captured_at,
    };
  }
  async create(userId, dto) {
    const instituteId = await this.access.requireInstitute(userId);
    return withTransaction(this.db, async (tx) => {
      const industry = await plain(
        tx.models.industry.findOne({
          where: defined({
            unitCode: dto.unit_code,
          }),
          transaction: tx.transaction,
        }),
      );
      if (!industry || !industry.status)
        throw new NotFoundException('Active industry not found');
      if (industry.allocatedInstituteId !== instituteId)
        throw new ForbiddenException(
          'Industry is not allocated to your institute',
        );
      const existingInspection = await plain(
        tx.models.fieldInspection.findOne({
          where: defined({ unitCode: industry.unitCode }),
          transaction: tx.transaction,
        }),
      );
      if (existingInspection)
        throw new ConflictException(
          'An inspection already exists for this unit code',
        );
      return createAndFetch(
        tx.models.fieldInspection,
        {
          ...this.fields(dto),
          unitCode: industry.unitCode,
          inspectorId: userId,
          instituteId,
        },
        {
          include: include,
          transaction: tx.transaction,
        },
      );
    });
  }
  async get(userId, id) {
    return withTransaction(this.db, async (tx) => {
      const record = await this.find(userId, id, tx, includeIndustryDetails);
      await addIndustryDetails(tx, [record]);
      await addStatusNames(tx, [record]);
      return record;
    });
  }
  async find(userId, id, db = this.db, associations = include) {
    const record = await plain(
      db.models.fieldInspection.findOne({
        where: defined({
          [Op.and]: [{ id }, await this.access.inspections(userId, db)],
        }),
        include: associations,
        transaction: db.transaction,
      }),
    );
    if (!record) throw new NotFoundException('Inspection not found');
    return record;
  }
  async assigned(userId, query) {
    const scope = await this.access.industries(userId);
    const where = query.search
      ? {
          [Op.and]: [
            scope,
            {
              [Op.or]: ['name', 'unit_code'].map((column) =>
                sqlWhere(
                  fn('LOCATE', query.search, col(`Industry.${column}`)),
                  Op.gt,
                  0,
                ),
              ),
            },
          ],
        }
      : scope;
    const total = await this.db.models.industry.count({
      where: defined(where),
      transaction: this.db.transaction,
    });
    const data =
      (query.page - 1) * query.limit < total
        ? await listIndustryDetails(
            this.db,
            where,
            {
              skip: (query.page - 1) * query.limit,
              take: query.limit,
            },
          )
        : [];
    return {
      data,
      count: data.length,
      total_count: total,
      page: query.page,
      limit: query.limit,
    };
  }
  async list(userId, query) {
    const from = query.from ? new Date(query.from) : null;
    const to = query.to ? new Date(query.to) : null;
    if (to && /^\d{4}-\d{2}-\d{2}$/.test(query.to))
      to.setUTCHours(23, 59, 59, 999);
    if (from && to && from > to)
      throw new BadRequestException('from must be before to');
    const where = {
      [Op.and]: [await this.access.inspections(userId)],
      status: query.status,
      unitCode: query.unit_code,
      ...((from || to) && {
        inspectionDate: {
          ...(from && { [Op.gte]: from }),
          ...(to && { [Op.lte]: to }),
        },
      }),
    };
    const searchIndustry = query.search
      ? {
          association: 'industry',
          required: true,
          where: {
            [Op.or]: ['unit_code', 'name'].map((column) =>
              sqlWhere(
                fn('LOCATE', query.search, col(`industry.${column}`)),
                Op.gt,
                0,
              ),
            ),
          },
        }
      : null;
    const listIncludes = searchIndustry
      ? [{ ...includeIndustryDetails[0], ...searchIndustry }, photosInclude]
      : includeIndustryDetails;
    return withTransaction(this.db, async (tx) => {
      const [items, total] = await Promise.all([
        plain(
          tx.models.fieldInspection.findAll({
            where: defined(where),
            include: listIncludes,
            offset: (query.page - 1) * query.limit,
            limit: query.limit,
            order: [
              ['createdAt', 'desc'],
              ['id', 'desc'],
            ],
            transaction: tx.transaction,
          }),
        ),
        plain(
          tx.models.fieldInspection.count({
            where: defined(where),
            ...(searchIndustry && {
              include: [{ ...searchIndustry, attributes: [] }],
            }),
            transaction: tx.transaction,
          }),
        ),
      ]);
      await addIndustryDetails(tx, items);
      await addStatusNames(tx, items);
      return { items, total, page: query.page, limit: query.limit };
    });
  }
  async update(userId, id, dto) {
    await this.access.requireInstitute(userId);
    return withTransaction(this.db, async (tx) => {
      const record = await this.find(userId, id, tx);
      const { version, ...fields } = dto;
      const result = await affected(
        tx.models.fieldInspection.update(
          { ...this.fields(fields), version: literal('version + 1') },
          {
            where: defined({
              id,
              instituteId: record.instituteId,
              status: 'DRAFT',
              version,
            }),
            transaction: tx.transaction,
          },
        ),
      );
      if (!result.count)
        throw new ConflictException(
          'Inspection changed or was submitted; reload before editing',
        );
      return this.find(userId, id, tx);
    });
  }
  async submit(userId, id, version) {
    await this.access.requireInstitute(userId);
    return withTransaction(this.db, async (tx) => {
      const record = await this.find(userId, id, tx);
      if (record.status === 'SUBMITTED') return record;
      if (record.version !== version)
        throw new ConflictException(
          'Inspection changed; reload before submitting',
        );
      const errors = submissionErrors(record);
      if (Object.keys(errors).length) throw new ValidationException(errors);
      const result = await affected(
        tx.models.fieldInspection.update(
          {
            status: 'SUBMITTED',
            submittedAt: new Date(),
            version: literal('version + 1'),
          },
          {
            where: defined({
              id,
              instituteId: record.instituteId,
              status: 'DRAFT',
              version,
            }),
            transaction: tx.transaction,
          },
        ),
      );
      if (!result.count)
        throw new ConflictException(
          'Inspection changed; reload before submitting',
        );
      return this.find(userId, id, tx);
    });
  }
  async upload(userId, id, files = []) {
    await this.access.requireInstitute(userId);
    const record = await this.find(userId, id);
    if (record.status !== 'DRAFT')
      throw new ConflictException('Submitted inspections cannot be edited');
    if (files.length < 1)
      throw new BadRequestException('Provide at least one media file');
    const mediaLimits = {
      photo: 5,
      bypass_media: 2,
      cooprational_media: 2,
    };
    const errors = {};
    const addMediaError = (field, message) => {
      errors[field] = errors[field]
        ? `${errors[field]}; ${message}`
        : message;
    };
    for (const [mediaField, maxCount] of Object.entries(mediaLimits)) {
      if (
        files.filter((file) => (file.mediaField ?? 'photo') === mediaField)
          .length > maxCount
      )
        addMediaError(
          mediaField,
          `Maximum ${maxCount} ${mediaField} files are allowed`,
        );
    }
    const photos = files.flatMap((file) => {
      const mediaField = file.mediaField ?? 'photo';
      const maxSize = mediaField === 'photo' ? 10 : 50;
      if (!Object.hasOwn(mediaLimits, mediaField)) {
        addMediaError('files', `Unsupported media field: ${mediaField}`);
        return [];
      }
      let valid = true;
      if (!file.size || file.size > maxSize * 1024 * 1024) {
        valid = false;
        addMediaError(
          mediaField,
          `Media files must be no larger than ${maxSize} MB`,
        );
      }
      const png = file.buffer
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      const jpeg =
        file.buffer[0] === 255 &&
        file.buffer[1] === 216 &&
        file.buffer[2] === 255;
      const isFtypVideo =
        file.buffer.length >= 12 &&
        file.buffer.toString('ascii', 4, 8) === 'ftyp';
      const quicktime =
        isFtypVideo && file.buffer.toString('ascii', 8, 12).startsWith('qt');
      const mp4 = isFtypVideo && !quicktime;
      const webm = file.buffer
        .subarray(0, 4)
        .equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
      const avi =
        file.buffer.length >= 12 &&
        file.buffer.toString('ascii', 0, 4) === 'RIFF' &&
        file.buffer.toString('ascii', 8, 12) === 'AVI ';
      const image = png || jpeg;
      const video = mp4 || webm || quicktime || avi;
      if ((!image && !video) || (mediaField === 'photo' && !image)) {
        valid = false;
        addMediaError(
          mediaField,
          mediaField === 'photo'
            ? 'Only JPEG or PNG photos are supported'
            : 'Only JPEG, PNG, MP4, MOV, WebM, or AVI files are supported',
        );
      }
      return valid
        ? [
            {
              file,
              mediaField,
              storageKey: `${randomUUID()}${png ? '.png' : jpeg ? '.jpg' : mp4 ? '.mp4' : webm ? '.webm' : quicktime ? '.mov' : '.avi'}`,
              mimeType: png
                ? 'image/png'
                : jpeg
                  ? 'image/jpeg'
                  : mp4
                    ? 'video/mp4'
                    : webm
                      ? 'video/webm'
                      : quicktime
                        ? 'video/quicktime'
                        : 'video/x-msvideo',
            },
          ]
        : [];
    });
    if (Object.keys(errors).length) throw new ValidationException(errors);
    const stagedPaths = [];
    try {
      await Promise.all(
        [
          ...new Set(
            photos.map(({ mediaField }) => this.storageRoots[mediaField]),
          ),
        ].map((directory) => mkdir(directory, { recursive: true })),
      );
      for (const { storageKey, file, mediaField } of photos) {
        const path = resolve(this.storageRoots[mediaField], storageKey);
        await writeFile(path, file.buffer, { flag: 'wx' });
        stagedPaths.push(path);
      }
      return await withTransaction(this.db, async (tx) => {
        // Updating the parent serializes photo changes and submission on this inspection.
        const locked = await affected(
          tx.models.fieldInspection.update(
            { version: literal('version + 1') },
            {
              where: defined({
                id,
                instituteId: record.instituteId,
                status: 'DRAFT',
                version: record.version,
              }),
              transaction: tx.transaction,
            },
          ),
        );
        if (!locked.count)
          throw new ConflictException(
            'Inspection changed; retry the photo upload',
          );
        const limitErrors = {};
        for (const [mediaField, maxCount] of Object.entries(mediaLimits)) {
          const existingCount = await plain(
            tx.models.inspectionPhoto.count({
              where: defined({ inspectionId: id, mediaField }),
              transaction: tx.transaction,
            }),
          );
          const newCount = photos.filter(
            (photo) => photo.mediaField === mediaField,
          ).length;
          if (existingCount + newCount > maxCount)
            limitErrors[mediaField] = `Maximum ${maxCount} ${mediaField} files are allowed per inspection`;
        }
        if (Object.keys(limitErrors).length)
          throw new ValidationException(limitErrors);
        const uploaded = await Promise.all(
          photos.map(({ file, storageKey, mimeType, mediaField }) =>
            createAndFetch(
              tx.models.inspectionPhoto,
              {
                inspectionId: id,
                storageKey,
                mimeType,
                mediaField,
                size: file.size,
              },
              {
                attributes: ['id', 'mimeType', 'mediaField', 'size', 'createdAt'],
                transaction: tx.transaction,
              },
            ),
          ),
        );
        const allPhotos = [
          ...(record.photos ?? []),
          ...photos.map(({ mediaField }) => ({ mediaField })),
        ];
        const errors = submissionErrors(record, allPhotos);
        const submitted = Object.keys(errors).length === 0;
        if (submitted) {
          const finalized = await affected(
            tx.models.fieldInspection.update(
              {
                status: 'SUBMITTED',
                submittedAt: new Date(),
                version: literal('version + 1'),
              },
              {
                where: defined({
                  id,
                  instituteId: record.instituteId,
                  status: 'DRAFT',
                  version: Number(record.version) + 1,
                }),
                transaction: tx.transaction,
              },
            ),
          );
          if (!finalized.count)
            throw new ConflictException(
              'Inspection changed; reload before submitting',
            );
        }
        Object.defineProperties(uploaded, {
          inspectionStatus: {
            value: submitted ? 'SUBMITTED' : 'DRAFT',
          },
          submissionErrors: {
            value: submitted ? undefined : errors,
          },
        });
        return uploaded;
      });
    } catch (error) {
      await Promise.allSettled(stagedPaths.map((path) => unlink(path)));
      throw error;
    }
  }
  async photo(userId, id, photoId) {
    await this.find(userId, id);
    return this.readPhotoFile(id, photoId);
  }
  async publicPhoto(id, unitCode, photoId) {
    const inspection = await plain(
      this.db.models.fieldInspection.findOne({
        where: defined({ id, unitCode }),
        attributes: ['id'],
      }),
    );
    if (!inspection) throw new NotFoundException('Photo not found');
    return this.readPhotoFile(id, photoId);
  }
  async readPhotoFile(id, photoId) {
    const photo = await plain(
      this.db.models.inspectionPhoto.findOne({
        where: defined({
          id: photoId,
          inspectionId: id,
        }),
        transaction: this.db.transaction,
      }),
    );
    if (!photo) throw new NotFoundException('Photo not found');
    const mediaField = photo.mediaField ?? 'photo';
    const root = this.storageRoots[mediaField];
    if (!root || basename(photo.storageKey) !== photo.storageKey)
      throw new NotFoundException('Photo not found');
    return {
      buffer: await readFile(
        resolve(root, photo.storageKey),
      ),
      mimeType: photo.mimeType,
    };
  }
  async media(userId, id) {
    return withTransaction(this.db, async (tx) => {
      await this.find(userId, id, tx);
      const rows = await tx.models.inspectionPhoto.findAll({
        where: defined({ inspectionId: id }),
        attributes: ['id', 'storageKey', 'mimeType', 'mediaField', 'size', 'createdAt'],
        order: [['id', 'ASC']],
        transaction: tx.transaction,
      });
      const items = rows.map((row) => {
        const item = row.get({ plain: true });
        const mediaField = item.mediaField ?? 'photo';
        const root = this.storageRoots[mediaField];
        if (!root || basename(item.storageKey) !== item.storageKey)
          throw new NotFoundException('Media file not found');
        return {
          ...item,
          mediaField,
          path: resolve(root, item.storageKey),
        };
      });
      return { inspectionId: id, items };
    });
  }
}
module.exports = { InspectionService };
