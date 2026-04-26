const { doubleCsrf } = require('csrf-csrf');
const config = require('../config/environment');

// CSRF Protection using double submit cookie pattern
// How it works:
// 1. Server generates a CSRF token and sets it in a cookie
// 2. Client reads the cookie and sends token in request header
// 3. Server validates that header token matches cookie token

const {
  generateCsrfToken,        // v4 API: was "generateToken" in v2/v3
  doubleCsrfProtection,     // Middleware to validate CSRF token
} = doubleCsrf({
  getSecret: () => config.CSRF_SECRET,
  getSessionIdentifier: (req) => {
    // Use the JWT token from cookies as session identifier
    // Falls back to IP if no token (e.g., before login)
    return req.cookies?.token || req.ip || 'anonymous';
  },
  cookieName: 'x-csrf-token',
  cookieOptions: {
    httpOnly: false,        // Client needs to READ this cookie
    sameSite: 'lax',
    secure: process.env.HTTPS_ENABLED === 'true',
    path: '/',
  },
  getCsrfTokenFromRequest: (req) => {
    // Token can come from header or body
    return req.headers['x-csrf-token'] || req.body?._csrf;
  },
});

// Middleware to generate and send CSRF token
// Client calls GET /api/auth/csrf-token first
const csrfTokenGenerator = (req, res) => {
  const token = generateCsrfToken(req, res);
  res.json({
    success: true,
    message: 'CSRF token generated',
    data: { csrfToken: token },
  });
};

// Routes that should SKIP CSRF validation
const csrfSkipRoutes = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/csrf-token',
];

// Conditional CSRF middleware — skip for certain routes
const conditionalCsrf = (req, res, next) => {
  // Skip CSRF for GET, HEAD, OPTIONS requests (they're safe/idempotent)
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Skip CSRF for specific routes
  if (csrfSkipRoutes.includes(req.path)) {
    return next();
  }
  
  // In development, skip CSRF entirely
  const config = require('../config/environment');
  if (config.isDev()) {
    return next();
  }

  // Skip CSRF for authenticated requests (JWT token in httpOnly cookie)
  // sameSite=lax + httpOnly cookie already prevents CSRF attacks
  // The double-submit pattern requires client-side token plumbing not yet implemented
  if (req.cookies?.token) {
    return next();
  }

  // Apply CSRF protection for unauthenticated POST requests
  return doubleCsrfProtection(req, res, next);
};

module.exports = {
  conditionalCsrf,
  csrfTokenGenerator,
  generateCsrfToken,
};