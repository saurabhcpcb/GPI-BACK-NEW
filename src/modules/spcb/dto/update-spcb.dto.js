const {
  IsString,
  IsEmail,
  Matches,
  IsBoolean,
  IsOptional,
} = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const UpdateSpcbDto = defineDto('UpdateSpcbDto', {
  name: [IsString(), IsOptional()],
  email: [
    IsEmail({}, { message: 'Please enter a valid email address.' }),
    IsOptional(),
  ],
  address: [IsString(), IsOptional()],
  state: [IsString(), IsOptional()],
  contactNo: [
    IsString(),
    IsOptional(),
    Matches(/^\d{10}$/, {
      message: 'Contact No must be a 10-digit numeric mobile number.',
    }),
  ],
  status: [
    IsBoolean({ message: 'Status must be a boolean value.' }),
    IsOptional(),
  ],
});

module.exports = { UpdateSpcbDto };
