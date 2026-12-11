const { IsString, IsNotEmpty, IsBoolean } = require('class-validator');
const { defineDto } = require('../../../common/validation/define-dto');

const CreateSectorDto = defineDto('CreateSectorDto', {
  name: [IsString(), IsNotEmpty({ message: 'Sector Name is required.' })],
  status: [
    IsBoolean({ message: 'Status must be a boolean value.' }),
    IsNotEmpty({ message: 'Status is required.' }),
  ],
});

module.exports = { CreateSectorDto };
