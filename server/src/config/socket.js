const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('./environment');
const User = require('../models/User');

// Initialize Socket.io with the HTTP server
const initializeSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: config.CLIENT_URL,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
    transports: ['websocket', 'polling'],
    // Max buffer size for messages
    maxHttpBufferSize: 1e6, // 1MB
  });

  // ===== SOCKET AUTHENTICATION MIDDLEWARE =====
  // Every socket connection must have a valid JWT
  io.use(async (socket, next) => {
    try {
      // Get token from handshake auth or cookies
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.cookie
          ?.split(';')
          ?.find((c) => c.trim().startsWith('token='))
          ?.split('=')[1];

      if (!token) {
        return next(new Error('Authentication required. No token provided.'));
      }

      // Verify JWT
      const decoded = jwt.verify(token, config.JWT_SECRET);

      // Find user
      const user = await User.findById(decoded.id).select('-password').lean();

      if (!user) {
        return next(new Error('User not found.'));
      }

      // Attach user to socket
      socket.user = user;
      socket.userId = user._id.toString();

      next();
    } catch (err) {
      if (err.name === 'JsonWebTokenError') {
        return next(new Error('Invalid token.'));
      }
      if (err.name === 'TokenExpiredError') {
        return next(new Error('Token expired.'));
      }
      return next(new Error('Authentication failed.'));
    }
  });

  console.log('✅ Socket.io initialized with authentication');

  return io;
};

module.exports = { initializeSocket };