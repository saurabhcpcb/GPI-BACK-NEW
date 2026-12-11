const {
  IsString,
  IsNotEmpty,
  IsEmail,
  Matches,
  IsBoolean,
} = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const CreateSpcbDto = defineDto('CreateSpcbDto', {
  name: [IsString(), IsNotEmpty({ message: 'SPCB Name is required.' })],
  email: [
    IsEmail({}, { message: 'Please enter a valid email address.' }),
    IsNotEmpty({ message: 'Email is required.' }),
  ],
  address: [IsString(), IsNotEmpty({ message: 'Address is required.' })],
  state: [IsString(), IsNotEmpty({ message: 'State is required.' })],
  contactNo: [
    IsString(),
    IsNotEmpty({ message: 'Contact No is required.' }),
    Matches(/^\d{10}$/, {
      message: 'Contact No must be a 10-digit numeric mobile number.',
    }),
  ],
  status: [
    IsBoolean({ message: 'Status must be a boolean value.' }),
    IsNotEmpty({ message: 'Status is required.' }),
  ],
});

module.exports = { CreateSpcbDto };
