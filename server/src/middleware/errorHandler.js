const ApiError = require('../utils/ApiError');
const config = require('../config/environment');

// Global error handling middleware
// This catches ALL errors — thrown manually or unexpected

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.stack = err.stack;

  // Log error in development
  if (config.isDev()) {
    console.error('❌ ERROR:', {
      message: error.message,
      statusCode: error.statusCode,
      stack: error.stack,
    });
  } else {
    // In production, log minimal info
    console.error('❌ ERROR:', error.message);
  }

  // ===== MONGOOSE ERRORS =====

  // Mongoose bad ObjectId (CastError)
  if (err.name === 'CastError') {
    const message = `Resource not found. Invalid ID: ${err.value}`;
    error = new ApiError(400, message);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    const message = `Duplicate value for '${field}': '${value}'. Please use another value.`;
    error = new ApiError(409, message);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => val.message);
    const message = `Validation failed: ${messages.join('. ')}`;
    error = new ApiError(400, message, messages);
  }

  // ===== JWT ERRORS =====

  // JWT invalid token
  if (err.name === 'JsonWebTokenError') {
    error = new ApiError(401, 'Invalid token. Please log in again.');
  }

  // JWT expired token
  if (err.name === 'TokenExpiredError') {
    error = new ApiError(401, 'Token expired. Please log in again.');
  }

  // ===== CSRF ERRORS =====
  if (err.code === 'EBADCSRFTOKEN') {
    error = new ApiError(403, 'Invalid CSRF token. Form has been tampered with.');
  }

  // ===== SEND RESPONSE =====
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors: error.errors || [],
    // Only show stack trace in development
    ...(config.isDev() && { stack: error.stack }),
  });
};

// 404 Not Found handler — for routes that don't exist
const notFoundHandler = (req, res, next) => {
  const error = new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`);
  next(error);
};

module.exports = { errorHandler, notFoundHandler };