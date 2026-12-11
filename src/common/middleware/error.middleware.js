const {
  UniqueConstraintError,
  ForeignKeyConstraintError,
  ValidationError,
} = require('sequelize');
const { MulterError } = require('multer');
const { HttpException, ValidationException } = require('../errors');

const notFound = (req, res) => {
  res.status(404).json({
    message: `Cannot ${req.method} ${req.originalUrl}`,
    errors: {},
    statusCode: 404,
  });
};
function errorHandler(logger) {
  return (error, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    let statusCode = 500;
    let message = 'Internal server error';
    let errors = {};
    if (error instanceof HttpException) {
      statusCode = error.getStatus();
      message = error.message;
      if (error instanceof ValidationException) errors = error.errors;
    } else if (error instanceof UniqueConstraintError) {
      statusCode = 409;
      message =
        error.parent?.sqlMessage?.includes(
          'field_inspections_unit_code_unique',
        ) || error.message?.includes('field_inspections_unit_code_unique')
          ? 'An inspection already exists for this unit code'
          : 'A record with these unique values already exists';
    } else if (error instanceof ForeignKeyConstraintError) {
      statusCode = 409;
      message = 'The record references another record or is still in use';
    } else if (error instanceof ValidationError) {
      statusCode = 400;
      message = 'Invalid database field values';
    } else if (error instanceof MulterError) {
      statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      message = error.message;
      if (error.field) errors = { [error.field]: error.message };
    } else if (
      error &&
      typeof error === 'object' &&
      'status' in error &&
      (error.status === 400 || error.status === 413)
    ) {
      statusCode = error.status;
      message =
        statusCode === 413
          ? 'Request entity too large'
          : 'Invalid JSON request body';
    } else {
      logger.error(
        error instanceof Error ? error.message : 'Unhandled request error',
        error instanceof Error ? error.stack : undefined,
        'HTTP',
      );
    }
    res.status(statusCode).json({ message, errors, statusCode });
  };
}

module.exports = { notFound, errorHandler };
