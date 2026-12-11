const {
  IsString,
  IsInt,
  IsOptional,
  IsBoolean,
  IsLatitude,
  IsLongitude,
} = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const UpdateIndustryDto = defineDto('UpdateIndustryDto', {
  allocatedInstituteId: [IsInt(), IsOptional()],
  name: [IsString(), IsOptional()],
  address: [IsString(), IsOptional()],
  latitude: [IsLatitude(), IsOptional()],
  longitude: [IsLongitude(), IsOptional()],
  unitCode: [IsString(), IsOptional()],
  state: [IsString(), IsOptional()],
  district: [IsString(), IsOptional()],
  regionalOffice: [IsString(), IsOptional()],
  sectorId: [IsInt({ message: 'Sector must be a valid ID.' }), IsOptional()],
  operationalStatus: [IsString(), IsOptional()],
  allocatedToId: [
    IsInt({ message: 'Allocated To must be a valid User ID.' }),
    IsOptional(),
  ],
  tributary: [IsString(), IsOptional()],
  status: [
    IsBoolean({ message: 'Status must be a boolean value.' }),
    IsOptional(),
  ],
});

module.exports = { UpdateIndustryDto };
