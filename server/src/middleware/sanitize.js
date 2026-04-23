const mongoSanitize = require('express-mongo-sanitize');
const xssClean = require('xss-clean');

// MongoDB query injection prevention
// Strips out $ and . from req.body, req.query, req.params
// Prevents attacks like: { "email": { "$gt": "" } }
const mongoSanitizeMiddleware = mongoSanitize({
  replaceWith: '_',    // Replace prohibited characters with underscore
  onSanitize: ({ req, key }) => {
    console.warn(`⚠️  Sanitized key: ${key} in ${req.originalUrl}`);
  },
});

// XSS attack prevention
// Strips HTML tags and script injections from user input
// Prevents attacks like: <script>alert('hacked')</script>
const xssCleanMiddleware = xssClean();

module.exports = {
  mongoSanitizeMiddleware,
  xssCleanMiddleware,
};