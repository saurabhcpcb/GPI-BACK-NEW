const {
  IsString,
  IsNotEmpty,
  IsEmail,
  Matches,
  IsInt,
  IsBoolean,
  IsOptional,
  MinLength,
} = require('class-validator');
const { Match } = require('../../../common/decorators/match.decorator');
const { defineDto } = require('../../../common/validation/define-dto');

const CreateUserDto = defineDto('CreateUserDto', {
  fName: [IsString(), IsNotEmpty({ message: 'First Name is required.' })],
  lName: [IsString(), IsOptional()],
  designation: [
    IsString(),
    IsNotEmpty({ message: 'Designation is required.' }),
  ],
  email: [
    IsEmail({}, { message: 'Please enter a valid email address.' }),
    IsNotEmpty({ message: 'Officer Email is required.' }),
  ],
  mobile: [
    IsString(),
    IsNotEmpty({ message: 'Officer Mobile is required.' }),
    Matches(/^\d{10}$/, {
      message: 'Officer Mobile must be a 10-digit numeric number.',
    }),
  ],
  userRoleId: [
    IsInt({ message: 'User Role must be a valid ID.' }),
    IsNotEmpty({ message: 'User Role is required.' }),
  ],
  instituteId: [
    IsInt({ message: 'Institute ID must be a number.' }),
    IsOptional(),
  ],
  spcbId: [IsInt({ message: 'SPCB ID must be a number.' }), IsOptional()],
  sectorId: [IsInt({ message: 'Sector ID must be a number.' }), IsOptional()],
  password: [
    IsString(),
    IsNotEmpty({ message: 'Password is required.' }),
    MinLength(6, { message: 'Password must be at least 6 characters long.' }),
  ],
  confirmPassword: [
    IsString(),
    IsNotEmpty({ message: 'Confirm Password is required.' }),
    Match('password', { message: 'Confirm Password must match Password.' }),
  ],
  address: [IsString(), IsNotEmpty({ message: 'Address is required.' })],
  state: [IsString(), IsNotEmpty({ message: 'State is required.' })],
  district: [IsString(), IsNotEmpty({ message: 'District is required.' })],
  pincode: [
    IsString(),
    IsNotEmpty({ message: 'Pincode is required.' }),
    Matches(/^\d{6}$/, { message: 'Pincode must be a 6-digit numeric value.' }),
  ],
  status: [
    IsBoolean({ message: 'Status must be a boolean value.' }),
    IsNotEmpty({ message: 'Status is required.' }),
  ],
});

module.exports = { CreateUserDto };
