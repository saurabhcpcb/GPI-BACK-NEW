class ApiResponse {
  statusCode;
  message;
  count;
  data;
  constructor(statusCode, message, count, data) {
    this.statusCode = statusCode;
    this.message = message;
    if (count !== undefined) {
      this.count = count;
    }
    this.data = data;
  }
  static success(data, message = 'Success', count, statusCode = 200) {
    return new ApiResponse(statusCode, message, count, data);
  }
  static error(message = 'An error occurred', statusCode = 400) {
    return new ApiResponse(statusCode, message);
  }
}

module.exports = { ApiResponse };
