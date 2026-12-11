const { IsEmail, IsNotEmpty, IsString, Matches } = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const VerifyOtpDto = defineDto('VerifyOtpDto', {
  email: [
    IsNotEmpty({ message: 'Email is required' }),
    IsEmail({}, { message: 'Please enter a valid email address' }),
  ],
  otp: [
    IsNotEmpty({ message: 'OTP is required' }),
    IsString(),
    Matches(/^\d{6}$/, { message: 'OTP must be a 6-digit numeric code' }),
  ],
});
const ResendOtpDto = defineDto('ResendOtpDto', {
  email: [
    IsNotEmpty({ message: 'Email is required' }),
    IsEmail({}, { message: 'Please enter a valid email address' }),
  ],
});

module.exports = { VerifyOtpDto, ResendOtpDto };
