const dotenv = require('dotenv');
const path = require('path');

// Load .env file from server root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Validate required environment variables
const requiredEnvVars = [
  'MONGO_URI',
  'JWT_SECRET',
  'JWT_EXPIRE',
  'COOKIE_SECRET',
  'CLIENT_URL',
];

const missingVars = requiredEnvVars.filter((varName) => !process.env[varName]);

if (missingVars.length > 0) {
  console.error(`❌ Missing required environment variables: ${missingVars.join(', ')}`);
  console.error('Please check your .env file');
  process.exit(1);
}

// Export all config in one place
const config = {
  // Server
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5000,

  // Database
  MONGO_URI: process.env.MONGO_URI,

  // JWT
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRE: process.env.JWT_EXPIRE || '7d',

  // Cookies
  COOKIE_SECRET: process.env.COOKIE_SECRET,
  // COOKIE_OPTIONS: {
  //   httpOnly: true,                              // XSS protection — JS can't access
  //   secure: process.env.NODE_ENV === 'production', // HTTPS only in production
  //   sameSite: 'strict',                          // CSRF protection
  //   maxAge: 7 * 24 * 60 * 60 * 1000,            // 7 days
  //   path: '/',
  // },
  COOKIE_OPTIONS: {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 days
},

  // CSRF
  CSRF_SECRET: process.env.CSRF_SECRET || 'csrf-secret-default',

  // CORS
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',

  // Rate Limiting
  RATE_LIMIT: {
    WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000, // 15 min
    MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  },

  // Contest defaults
  CONTEST: {
    DEFAULT_WARNING_TIMEOUT: 10,    // seconds
    DEFAULT_MAX_WARNINGS: 1,        // warnings before flag
    SUBMISSION_DELAY: 10000,         // 10 seconds fake compile
  },

  isDev() {
    return this.NODE_ENV === 'development';
  },

  isProd() {
    return this.NODE_ENV === 'production';
  },
};

module.exports = config;