const compression = require('compression');

// Compression middleware — gzip responses > 1kb
const compressionMiddleware = compression({
  level: 6,
  threshold: 1024, // Only compress responses > 1kb
  filter: (req, res) => {
    // Don't compress SSE or WebSocket upgrades
    if (req.headers['accept'] === 'text/event-stream') {
      return false;
    }
    return compression.filter(req, res);
  },
});

// Response time header — useful for debugging
const responseTime = (req, res, next) => {
  const start = process.hrtime();

  res.on('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(start);
    const ms = (seconds * 1000 + nanoseconds / 1e6).toFixed(2);
    // Log slow requests (> 1 second)
    if (ms > 1000) {
      console.warn(`⚠️ Slow request: ${req.method} ${req.originalUrl} — ${ms}ms`);
    }
  });

  next();
};

// Cache control headers for API responses
const apiCacheControl = (req, res, next) => {
  // Don't cache by default for API
  if (req.path.startsWith('/api/')) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
  }
  next();
};

module.exports = {
  compressionMiddleware,
  responseTime,
  apiCacheControl,
};