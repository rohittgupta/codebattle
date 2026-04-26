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

// ============================
// GRACEFUL SHUTDOWN
// ============================
const gracefulShutdown = async (signal) => {
  console.log(`\n🛑 ${signal} received. Starting graceful shutdown...`);

  // 1. Stop accepting new connections
  server.close(() => {
    console.log('   ✅ HTTP server closed');
  });

  // 2. Close Socket.io connections
  if (io) {
    io.close(() => {
      console.log('   ✅ Socket.io connections closed');
    });
  }

  // 3. Close database connection
  try {
    const mongoose = require('mongoose');
    await mongoose.connection.close();
    console.log('   ✅ MongoDB connection closed');
  } catch (err) {
    console.error('   ❌ Error closing MongoDB:', err.message);
  }

  // 4. Exit
  console.log('👋 Shutdown complete. Goodbye!');
  process.exit(0);
};

// Listen for termination signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught errors in production
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection:', reason);
  // Don't crash in production — log and continue
  if (process.env.NODE_ENV !== 'production') {
    process.exit(1);
  }
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  // Must exit on uncaught exception
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});
startServer();