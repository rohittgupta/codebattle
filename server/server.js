const http = require('http');
const app = require('./src/app');
const config = require('./src/config/environment');
const { connectDB, disconnectDB } = require('./src/config/db');
const { initializeSocket } = require('./src/config/socket');
const { setupSocketHandlers } = require('./src/socket/index');

// Create HTTP server (needed for Socket.io)
const server = http.createServer(app);

// Initialize Socket.io on the HTTP server
const io = initializeSocket(server);

// Setup socket event handlers
setupSocketHandlers(io);

// Make io accessible to routes/controllers via app
app.set('io', io);

// Also make io accessible globally for services that need it
global.io = io;

// ===== START SERVER =====
const startServer = async () => {
  try {
    // 1. Connect to MongoDB first
    await connectDB();

    // 2. Start HTTP server
    server.listen(config.PORT, () => {
      console.log('');
      console.log('='.repeat(55));
      console.log(`⚡ CodeBattle Server`);
      console.log(`   Environment  : ${config.NODE_ENV}`);
      console.log(`   Port         : ${config.PORT}`);
      console.log(`   API URL      : http://localhost:${config.PORT}/api`);
      console.log(`   Health Check : http://localhost:${config.PORT}/api/health`);
      console.log(`   WebSocket    : ws://localhost:${config.PORT}`);
      console.log(`   Client URL   : ${config.CLIENT_URL}`);
      console.log('='.repeat(55));
      console.log('');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

// ===== GRACEFUL SHUTDOWN =====
const shutdown = async (signal) => {
  console.log(`\n${signal} received. Starting graceful shutdown...`);

  server.close(async () => {
    console.log('HTTP server closed');

    io.close(() => {
      console.log('Socket.io connections closed');
    });

    await disconnectDB();

    console.log('Graceful shutdown complete');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION:', err.message);
  shutdown('UNHANDLED_REJECTION');
});

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err.message);
  shutdown('UNCAUGHT_EXCEPTION');
});

startServer();