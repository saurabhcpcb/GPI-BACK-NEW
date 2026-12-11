const { ApiResponse } = require('./api-response.util');

function listResponse(result, message) {
  return {
    ...ApiResponse.success(result.data, message, result.count),
    total_count: result.total_count,
    page: result.page,
    limit: result.limit,
  };
}

module.exports = { listResponse };
