const { Transform, Type } = require('class-transformer');
const {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} = require('class-validator');
const { defineDto } = require('../../common/validation/define-dto');
const { normalizeApiDateTime } = require('../../common/utils/date-time.util');
const { inspectionLookups } = require('./inspection-lookups');

const optionalDate = [
  IsOptional(),
  Transform(({ value }) => normalizeApiDateTime(value), { toClassOnly: true }),
  IsDateString(
    { strict: true },
    {
      message:
        '$property must be a valid DD-MM-YYYY or DD-MM-YYYY HH:mm:ss date',
    },
  ),
];

const InspectionFieldsDto = defineDto('InspectionFieldsDto', {
  inspection_date: optionalDate,
  unit_status: [
    IsOptional(),
    IsIn(Object.keys(inspectionLookups.functional_status)),
  ],
  etp_status: [IsOptional(), IsIn(Object.keys(inspectionLookups.etp_status))],
  production_unit: [
    IsOptional(),
    IsIn([...Object.keys(inspectionLookups.production_unit), 'TCD']),
  ],
  production_unit_other: [IsOptional(), IsString(), MaxLength(100)],
  production_value: [
    IsOptional(),
    IsNumber({ maxDecimalPlaces: 4 }),
    Min(0),
    Max(99999999999999),
  ],
  bypass_observed: [IsOptional(), IsBoolean()],
  bypass_details: [IsOptional(), IsString(), MaxLength(10000)],
  bypass_sample: [IsOptional(), IsBoolean()],
  bypass_address: [IsOptional(), IsString(), MaxLength(10000)],
  cooperative_observed: [IsOptional(), IsBoolean()],
  cooperative_details: [IsOptional(), IsString(), MaxLength(10000)],
  specific_observation: [IsOptional(), IsString(), MaxLength(10000)],
  latitude: [IsOptional(), IsLatitude()],
  longitude: [IsOptional(), IsLongitude()],
  bypass_latitude: [IsOptional(), IsLatitude()],
  bypass_longitude: [IsOptional(), IsLongitude()],
  gps_accuracy_meters: [IsOptional(), IsNumber(), Min(0), Max(100000)],
  location_captured_at: optionalDate,
});
const CreateInspectionDto = defineDto(
  'CreateInspectionDto',
  {
    unit_code: [IsString(), IsNotEmpty(), MaxLength(191)],
  },
  { extends: InspectionFieldsDto },
);
const UpdateInspectionDto = defineDto(
  'UpdateInspectionDto',
  {
    version: [IsInt(), Min(1)],
  },
  { extends: InspectionFieldsDto },
);
const SubmitInspectionDto = defineDto('SubmitInspectionDto', {
  version: [IsInt(), Min(1)],
});
const InspectionListDto = defineDto(
  'InspectionListDto',
  {
    page: [Type(() => Number), IsInt(), Min(1)],
    limit: [Type(() => Number), IsInt(), Min(1), Max(100)],
    status: [IsOptional(), IsIn(['DRAFT', 'SUBMITTED'])],
    unit_code: [IsOptional(), IsString(), IsNotEmpty(), MaxLength(191)],
    search: [
      IsOptional(),
      Transform(({ value }) =>
        typeof value === 'string' ? value.trim() : value,
      ),
      IsString(),
      IsNotEmpty(),
      MaxLength(191),
    ],
    from: optionalDate,
    to: optionalDate,
  },
  { defaults: { page: 1, limit: 20 } },
);
module.exports = {
  InspectionFieldsDto,
  CreateInspectionDto,
  UpdateInspectionDto,
  SubmitInspectionDto,
  InspectionListDto,
};
