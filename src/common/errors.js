class HttpException extends Error {
  response;
  status;
  constructor(response, status) {
    super(
      typeof response === 'string'
        ? response
        : Array.isArray(response.message)
          ? response.message[0]
          : (response.message ?? 'Request failed'),
    );
    this.response = response;
    this.status = status;
    this.name = new.target.name;
  }
  getStatus() {
    return this.status;
  }
  getResponse() {
    return this.response;
  }
}
class BadRequestException extends HttpException {
  constructor(message = 'Bad Request') {
    super(message, 400);
  }
}
class UnauthorizedException extends HttpException {
  constructor(message = 'Unauthorized') {
    super(message, 401);
  }
}
class ForbiddenException extends HttpException {
  constructor(message = 'Forbidden') {
    super(message, 403);
  }
}
class NotFoundException extends HttpException {
  constructor(message = 'Not Found') {
    super(message, 404);
  }
}
class ConflictException extends HttpException {
  constructor(message = 'Conflict') {
    super(message, 409);
  }
}
class InternalServerErrorException extends HttpException {
  constructor(message = 'Internal server error') {
    super(message, 500);
  }
}
class ServiceUnavailableException extends HttpException {
  constructor(message = 'Service unavailable') {
    super(message, 503);
  }
}
class ValidationException extends BadRequestException {
  errors;
  constructor(errors, message) {
    super(message ?? Object.values(errors)[0] ?? 'Validation failed');
    this.errors = errors;
  }
}
function buildValidationErrors(errors, parent = '') {
  const result = {};
  for (const error of errors) {
    const field = parent ? `${parent}.${error.property}` : error.property;
    if (error.constraints)
      result[field] =
        error.constraints.isNotEmpty ??
        error.constraints.isDefined ??
        Object.values(error.constraints)[0];
    if (error.children?.length)
      Object.assign(result, buildValidationErrors(error.children, field));
  }
  return result;
}

module.exports = {
  HttpException,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
  ServiceUnavailableException,
  ValidationException,
  buildValidationErrors,
};
