const { Transform, Type } = require('class-transformer');
const {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} = require('class-validator');
const { defineDto } = require('../../common/validation/define-dto');
const { inspectionStatuses } = require('./inspection-report-status');

const reportGroups = ['state', 'ro', 'institute', 'sector'];
const ReportIndustryFilterDto = defineDto(
  'ReportIndustryFilterDto',
  {
    type: [IsIn(reportGroups)],
    value: [IsString(), IsNotEmpty(), MaxLength(191)],
    search: [
      IsOptional(),
      Transform(({ value }) =>
        typeof value === 'string' ? value.trim() : value,
      ),
      IsString(),
      IsNotEmpty(),
      MaxLength(191),
    ],
    page: [Type(() => Number), IsInt(), Min(1), Max(2147483647)],
    limit: [Type(() => Number), IsInt(), Min(1), Max(100)],
  },
  { defaults: { page: 1, limit: 20 } },
);

const InspectionIndustryFilterDto = defineDto(
  'InspectionIndustryFilterDto',
  {
    status: [
      IsIn([
        'allotted',
        'inspection_pending',
        'final_report_pending',
        ...Object.keys(inspectionStatuses),
      ]),
    ],
    search: [
      IsOptional(),
      Transform(({ value }) =>
        typeof value === 'string' ? value.trim() : value,
      ),
      IsString(),
      MaxLength(191),
    ],
    page: [Type(() => Number), IsInt(), Min(1), Max(2147483647)],
    limit: [Type(() => Number), IsInt(), Min(1), Max(100)],
  },
  { defaults: { status: 'allotted', page: 1, limit: 20 } },
);

module.exports = {
  ReportIndustryFilterDto,
  InspectionIndustryFilterDto,
};
