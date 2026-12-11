const {
  IsString,
  IsNotEmpty,
  IsEmail,
  Matches,
  IsBoolean,
} = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const CreateInstituteDto = defineDto('CreateInstituteDto', {
  name: [IsString(), IsNotEmpty({ message: 'Institute Name is required.' })],
  email: [
    IsEmail({}, { message: 'Please enter a valid email address.' }),
    IsNotEmpty({ message: 'Email is required.' }),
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

module.exports = { CreateInstituteDto };
