// Consistent API response format
// Every successful response goes through this

class ApiResponse {
  constructor(statusCode, message = 'Success', data = null) {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
  }

  // Factory methods for common responses
  static ok(message = 'Success', data = null) {
    return new ApiResponse(200, message, data);
  }

  static created(message = 'Created', data = null) {
    return new ApiResponse(201, message, data);
  }

  static noContent(message = 'No Content') {
    return new ApiResponse(204, message);
  }

  // Send response helper — use in controllers
  static send(res, statusCode, message, data = null) {
    return res.status(statusCode).json(new ApiResponse(statusCode, message, data));
  }
}

module.exports = ApiResponse;