const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const hpp = require('hpp');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const config = require('./config/environment');
const { mongoSanitizeMiddleware, xssCleanMiddleware } = require('./middleware/sanitize');
const { apiLimiter } = require('./middleware/rateLimiter');
const { conditionalCsrf } = require('./middleware/csrf');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const { compressionMiddleware, responseTime, apiCacheControl } = require('./middleware/performance');

// Import route files
const authRoutes = require('./routes/auth.routes');
const contestRoutes = require('./routes/contest.routes');
const problemRoutes = require('./routes/problem.routes');
const submissionRoutes = require('./routes/submission.routes');
const leaderboardRoutes = require('./routes/leaderboard.routes');
const adminRoutes = require('./routes/admin.routes');
const proctoringRoutes = require('./routes/proctoring.routes');

const app = express();

// ===== SECURITY MIDDLEWARE (Order matters!) =====

// 1. Helmet — sets various HTTP security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        connectSrc: ["'self'", 'ws:', 'wss:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// 2. CORS — restrict which origins can access our API
app.use(
  cors({
    origin: config.CLIENT_URL,
    credentials: true,              // Allow cookies to be sent
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-csrf-token'],
  })
);

// 3. HPP — prevent HTTP parameter pollution
// e.g., ?sort=name&sort=date → takes only last value
app.use(hpp());

// 4. Body parser — parse JSON bodies (limit size to prevent abuse)
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// 5. Cookie parser — parse cookies from request
app.use(cookieParser(config.COOKIE_SECRET));

// 6. MongoDB query injection sanitization
app.use(mongoSanitizeMiddleware);

// 7. XSS clean — sanitize user input
app.use(xssCleanMiddleware);

// 8. Rate limiting — prevent brute force / DDoS
app.use('/api', apiLimiter);

// 9. CSRF protection (applied conditionally — see csrf.js)
app.use(conditionalCsrf);

// ===== LOGGING =====
if (config.isDev()) {
  app.use(morgan('dev'));
  // Output example: GET /api/contests 200 12.345 ms
}

// ===== HEALTH CHECK ROUTE =====
// Health check — detailed for production monitoring
app.get('/api/health', async (req, res) => {
  const mongoose = require('mongoose');

  const healthcheck = {
    success: true,
    message: 'Server is healthy',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()) + 's',
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0',
      services: {
        server: 'running',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      },
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB',
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + 'MB',
      },
    },
  };

  // If DB is disconnected, still return 200 but flag it
  if (mongoose.connection.readyState !== 1) {
    healthcheck.data.status = 'degraded';
    healthcheck.message = 'Server running but database disconnected';
  }

  res.status(200).json(healthcheck);
});

// Performance middleware
app.use(compressionMiddleware);
app.use(responseTime);
app.use(apiCacheControl);

// ===== API ROUTES =====
app.use('/api/auth', authRoutes);
app.use('/api/contests', contestRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api/proctoring', proctoringRoutes);

// ===== ERROR HANDLING =====
// 404 handler — must be after all routes
app.use(notFoundHandler);

// Global error handler — must be last middleware
app.use(errorHandler);

module.exports = app;