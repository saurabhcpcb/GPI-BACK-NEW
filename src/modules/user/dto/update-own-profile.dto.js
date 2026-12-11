const {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const UpdateOwnProfileDto = defineDto('UpdateOwnProfileDto', {
  f_name: [IsString(), IsNotEmpty(), IsOptional(), MaxLength(191)],
  l_name: [IsString(), IsNotEmpty(), IsOptional(), MaxLength(191)],
});

module.exports = { UpdateOwnProfileDto };
