const {
  IsString,
  IsEmail,
  Matches,
  IsInt,
  IsBoolean,
  IsOptional,
  MinLength,
} = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const UpdateUserDto = defineDto('UpdateUserDto', {
  fName: [IsString(), IsOptional()],
  lName: [IsString(), IsOptional()],
  designation: [IsString(), IsOptional()],
  email: [
    IsEmail({}, { message: 'Please enter a valid email address.' }),
    IsOptional(),
  ],
  mobile: [
    IsString(),
    IsOptional(),
    Matches(/^\d{10}$/, {
      message: 'Officer Mobile must be a 10-digit numeric number.',
    }),
  ],
  userRoleId: [IsInt(), IsOptional()],
  instituteId: [IsInt(), IsOptional()],
  spcbId: [IsInt(), IsOptional()],
  sectorId: [IsInt(), IsOptional()],
  password: [
    IsString(),
    IsOptional(),
    MinLength(6, { message: 'Password must be at least 6 characters long.' }),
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

module.exports = { UpdateUserDto };
