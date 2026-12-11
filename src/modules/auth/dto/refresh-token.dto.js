const { IsNotEmpty, IsString } = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const RefreshTokenDto = defineDto('RefreshTokenDto', {
  refreshToken: [
    IsNotEmpty({ message: 'Refresh token is required' }),
    IsString(),
  ],
});

module.exports = { RefreshTokenDto };
