const { IsEmail, IsNotEmpty, IsString, MinLength, MaxLength } = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const LoginDto = defineDto('LoginDto', {
  email: [
    IsNotEmpty({ message: 'Email is required' }),
    IsEmail({}, { message: 'Please enter a valid email address' }),
  ],
  password: [
    IsNotEmpty({ message: 'Password is required' }),
    IsString(),
    MinLength(6, { message: 'Password must be at least 6 characters' }),
    MaxLength(16, { message: 'Password must not exceed 16 characters' }),
  ],
  captchaId: [IsNotEmpty({ message: 'Captcha ID is required' }), IsString()],
  captchaCode: [
    IsNotEmpty({ message: 'Captcha Code is required' }),
    IsString(),
  ],
});

module.exports = { LoginDto };
