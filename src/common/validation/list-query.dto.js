const { Transform, Type } = require('class-transformer');
const {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} = require('class-validator');
const { defineDto } = require('./define-dto');

const ListQueryDto = defineDto(
  'ListQueryDto',
  {
    search: [
      IsOptional(),
      Transform(({ value }) =>
        typeof value === 'string' ? value.trim() : value,
      ),
      IsString(),
      IsNotEmpty(),
      MaxLength(191),
    ],
    page: [Type(() => Number), IsInt(), Min(1), Max(2147483647)],
    limit: [Type(() => Number), IsInt(), Min(1), Max(100)],
  },
  { defaults: { page: 1, limit: 20 } },
);

module.exports = { ListQueryDto };
