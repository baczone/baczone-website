'use strict';

// خطأ متوقع بيوصل للواجهة بشكل { error: { message, code, details } }
class ApiError extends Error {
  constructor(status, message, code, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status || 500;
    this.code = code || 'ERROR';
    this.details = details || null;
  }

  static badRequest(message, code, details) {
    return new ApiError(400, message, code || 'BAD_REQUEST', details);
  }

  static unauthorized(message, code) {
    return new ApiError(401, message, code || 'UNAUTHORIZED');
  }

  static forbidden(message, code) {
    return new ApiError(403, message, code || 'FORBIDDEN');
  }

  static notFound(message, code) {
    return new ApiError(404, message, code || 'NOT_FOUND');
  }

  static conflict(message, code) {
    return new ApiError(409, message, code || 'CONFLICT');
  }
}

module.exports = ApiError;
