const { plainToInstance } = require('class-transformer');
const { validate } = require('class-validator');
const { buildValidationErrors, ValidationException } = require('../errors');

function validateInput(type, source = 'body', message) {
  return async (req, res, next) => {
    try {
      const value = req[source] ?? {};
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new ValidationException(
          { [source]: 'An object is required' },
          message,
        );
      }
      const input = plainToInstance(type, value);
      const errors = await validate(input, {
        whitelist: true,
        forbidUnknownValues: false,
      });
      if (errors.length)
        throw new ValidationException(buildValidationErrors(errors), message);
      res.locals[source] = input;
      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = { validateInput };
