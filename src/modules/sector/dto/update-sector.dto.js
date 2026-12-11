const { IsString, IsBoolean, IsOptional } = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const UpdateSectorDto = defineDto('UpdateSectorDto', {
  name: [IsString(), IsOptional()],
  status: [
    IsBoolean({ message: 'Status must be a boolean value.' }),
    IsOptional(),
  ],
});

module.exports = { UpdateSectorDto };
