const rateLimit = require('express-rate-limit');
const config = require('../config/environment');

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: config.RATE_LIMIT.WINDOW_MS,    // 15 minutes
  max: config.RATE_LIMIT.MAX_REQUESTS,       // 100 requests per window
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many requests. Please try again later.',
  },
  standardHeaders: true,   // Return rate limit info in headers
  legacyHeaders: false,    // Disable X-RateLimit headers
  // Skip rate limiting in development (optional — comment out if you want to test)
  // skip: () => config.isDev(),
});

// Stricter limiter for auth routes (login/register)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,    // 15 minutes
  max: 10,                      // 10 attempts per 15 minutes
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Limiter for submission routes
const submissionLimiter = rateLimit({
  windowMs: 60 * 1000,         // 1 minute
  max: 10,                      // 10 submissions per minute
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many submissions. Please wait before submitting again.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  apiLimiter,
  authLimiter,
  submissionLimiter,
};