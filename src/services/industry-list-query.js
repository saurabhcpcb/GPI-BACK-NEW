const { Op } = require('sequelize');
const { defined, plain } = require('../database/query-helpers');
async function listIndustryDetails(db, where, pagination, filters = []) {
  const industries = await plain(
    db.models.industry.findAll({
      where: defined(where),
      offset: pagination.offset ?? pagination.skip,
      limit: pagination.limit ?? pagination.take,
      order: [['id', 'asc']],
      attributes: [
        'id',
        'unitCode',
        'name',
        'state',
        'district',
        'sectorId',
        'allocatedToId',
        'allocatedInstituteId',
        'status',
      ],
      include: [
        ...filters,
        {
          association: 'sector',
          attributes: ['name'],
        },
        {
          association: 'allocatedInstitute',
          attributes: ['name'],
        },
        {
          association: 'allocatedTo',
          attributes: ['fName', 'lName'],
        },
      ],
      transaction: db.transaction,
    }),
  );
  const located = await resolveIndustryLocations(db, industries);
  return located.map(
    ({ sector, allocatedTo, allocatedInstitute, ...industry }) => ({
      ...industry,
      sectorName: sector?.name ?? null,
      allocatedInstituteName: allocatedInstitute?.name ?? null,
      allocatedToName:
        [allocatedTo?.fName, allocatedTo?.lName]
          .map((name) => name?.trim())
          .filter(Boolean)
          .join(' ') || null,
    }),
  );
}

async function resolveIndustryLocations(db, industries) {
  if (!industries.length) return [];
  // Geography is stored as strings: current records use IDs, legacy records may use names.
  const masterId = (value) =>
    /^\d+$/.test(value) && Number(value) > 0 && Number(value) <= 2147483647
      ? Number(value)
      : null;
  const stateIds = [
    ...new Set(
      industries
        .map((item) => masterId(item.state))
        .filter((id) => id !== null),
    ),
  ];
  const districtIds = [
    ...new Set(
      industries
        .map((item) => masterId(item.district))
        .filter((id) => id !== null),
    ),
  ];
  const [states, districts] = await Promise.all([
    plain(
      db.models.state.findAll({
        where: defined({
          id: { [Op.in]: stateIds },
        }),
        attributes: ['id', 'name'],
        transaction: db.transaction,
      }),
    ),
    plain(
      db.models.district.findAll({
        where: defined({
          id: { [Op.in]: districtIds },
        }),
        attributes: ['id', 'name'],
        transaction: db.transaction,
      }),
    ),
  ]);
  const stateNames = new Map(states.map((item) => [item.id, item.name]));
  const districtNames = new Map(districts.map((item) => [item.id, item.name]));
  return industries.map((industry) => {
    const stateId = masterId(industry.state);
    const districtId = masterId(industry.district);
    return {
      ...industry,
      stateId,
      stateName:
        stateId === null ? industry.state : (stateNames.get(stateId) ?? null),
      state:
        stateId === null ? industry.state : (stateNames.get(stateId) ?? null),
      districtId,
      districtName:
        districtId === null
          ? industry.district
          : (districtNames.get(districtId) ?? null),
      district:
        districtId === null
          ? industry.district
          : (districtNames.get(districtId) ?? null),
    };
  });
}
module.exports = { listIndustryDetails, resolveIndustryLocations };
