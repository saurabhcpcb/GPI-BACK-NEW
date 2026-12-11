const {
  IsString,
  IsEmail,
  Matches,
  IsBoolean,
  IsOptional,
} = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const UpdateInstituteDto = defineDto('UpdateInstituteDto', {
  name: [IsString(), IsOptional()],
  email: [
    IsEmail({}, { message: 'Please enter a valid email address.' }),
    IsOptional(),
  ],
  address: [IsString(), IsOptional()],
  state: [IsString(), IsOptional()],
  district: [IsString(), IsOptional()],
  pincode: [
    IsString(),
    IsOptional(),
    Matches(/^\d{6}$/, { message: 'Pincode must be a 6-digit numeric value.' }),
  ],
  status: [
    IsBoolean({ message: 'Status must be a boolean value.' }),
    IsOptional(),
  ],
});

module.exports = { UpdateInstituteDto };
