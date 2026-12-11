const {
  IsString,
  IsNotEmpty,
  IsInt,
  IsOptional,
  IsBoolean,
  IsLatitude,
  IsLongitude,
} = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const CreateIndustryDto = defineDto('CreateIndustryDto', {
  allocatedInstituteId: [IsInt(), IsOptional()],
  name: [IsString(), IsNotEmpty({ message: 'Industry Name is required.' })],
  address: [IsString(), IsOptional()],
  latitude: [IsLatitude(), IsOptional()],
  longitude: [IsLongitude(), IsOptional()],
  unitCode: [IsString(), IsNotEmpty({ message: 'Unit Code is required.' })],
  state: [IsString(), IsNotEmpty({ message: 'State is required.' })],
  district: [IsString(), IsNotEmpty({ message: 'District is required.' })],
  regionalOffice: [
    IsString(),
    IsNotEmpty({ message: 'Regional Office is required.' }),
  ],
  sectorId: [
    IsInt({ message: 'Sector must be a valid ID.' }),
    IsNotEmpty({ message: 'Sector is required.' }),
  ],
  operationalStatus: [
    IsString(),
    IsNotEmpty({ message: 'Operational Status is required.' }),
  ],
  allocatedToId: [
    IsInt({ message: 'Allocated To must be a valid User ID.' }),
    IsOptional(),
  ],
  tributary: [
    IsString(),
    IsNotEmpty({ message: 'Tributaries (River Basin) is required.' }),
  ],
  status: [
    IsBoolean({ message: 'Status must be a boolean value.' }),
    IsNotEmpty({ message: 'Status is required.' }),
  ],
});

module.exports = { CreateIndustryDto };
