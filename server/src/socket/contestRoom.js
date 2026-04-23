const Contest = require('../models/Contest');
const Registration = require('../models/Registration');
const ActivityLog = require('../models/ActivityLog');

// Track online users per contest
// Structure: { contestId: { userId: socketId } }
const onlineUsers = new Map();

// Track user's active contest
// Structure: { socketId: { userId, contestId } }
const socketMap = new Map();

// Get online count for a contest
const getOnlineCount = (contestId) => {
  const users = onlineUsers.get(contestId);
  return users ? users.size : 0;
};

// Get all online user IDs for a contest
const getOnlineUserIds = (contestId) => {
  const users = onlineUsers.get(contestId);
  return users ? Array.from(users.keys()) : [];
};

// Check if a specific user is online in a contest
const isUserOnline = (contestId, userId) => {
  const users = onlineUsers.get(contestId);
  return users ? users.has(userId) : false;
};

const setupContestRoom = (io, socket) => {
  // ===== JOIN CONTEST ROOM =====
  socket.on('join_contest', async (data) => {
    try {
      const { contestId } = data;
      const userId = socket.userId;

      if (!contestId) {
        return socket.emit('error', { message: 'contestId is required' });
      }

      // Verify contest exists
      const contest = await Contest.findById(contestId);
      if (!contest) {
        return socket.emit('error', { message: 'Contest not found' });
      }

      // Verify user is registered
      const registration = await Registration.findOne({
        user: userId,
        contest: contestId,
      });

      const isCreator = contest.creator.toString() === userId;

      if (!registration && !isCreator) {
        return socket.emit('error', {
          message: 'You are not registered for this contest',
        });
      }

      // Join socket rooms
      socket.join(`contest:${contestId}`);       // Main contest room
      socket.join(`user:${userId}`);              // Personal room

      // If creator, also join admin room
      if (isCreator) {
        socket.join(`contest:${contestId}:admin`);
      }

      // Track online status
      if (!onlineUsers.has(contestId)) {
        onlineUsers.set(contestId, new Map());
      }
      onlineUsers.get(contestId).set(userId, socket.id);

      // Track socket mapping
      socketMap.set(socket.id, { userId, contestId });

      // Update registration status if contest is live
      if (registration && registration.status === 'registered') {
        contest.updateStatus();
        if (contest.status === 'live') {
          registration.status = 'participating';
          await registration.save();
        }
      }

      // Log activity
      await ActivityLog.create({
        contest: contestId,
        user: userId,
        type: 'join',
        message: `${socket.user.displayName} joined the contest`,
        metadata: { socketId: socket.id },
      });

      // Notify the user
      socket.emit('joined_contest', {
        contestId,
        contestTitle: contest.title,
        status: contest.updateStatus(),
        startTime: contest.startTime,
        endTime: contest.endTime,
        timeRemaining: contest.getTimeRemaining(),
        onlineCount: getOnlineCount(contestId),
        message: 'Successfully joined contest room',
      });

      // Notify everyone in contest
      io.to(`contest:${contestId}`).emit('participant_joined', {
        userId,
        username: socket.user.username,
        displayName: socket.user.displayName,
        onlineCount: getOnlineCount(contestId),
      });

      // Notify admin room
      io.to(`contest:${contestId}:admin`).emit('admin_activity', {
        type: 'join',
        userId,
        username: socket.user.username,
        message: `${socket.user.displayName} joined the contest`,
        timestamp: new Date().toISOString(),
      });

      io.to(`contest:${contestId}:admin`).emit('admin_live_count', {
        online: getOnlineCount(contestId),
        total: contest.participantCount,
        onlineUsers: getOnlineUserIds(contestId),
      });

      console.log(`👤 ${socket.user.username} joined contest ${contestId} (Online: ${getOnlineCount(contestId)})`);
    } catch (error) {
      console.error('Error in join_contest:', error.message);
      socket.emit('error', { message: 'Failed to join contest' });
    }
  });

  // ===== LEAVE CONTEST ROOM =====
  socket.on('leave_contest', async (data) => {
    try {
      const { contestId } = data;
      const userId = socket.userId;

      // Leave socket rooms
      socket.leave(`contest:${contestId}`);
      socket.leave(`contest:${contestId}:admin`);

      // Remove from online tracking
      if (onlineUsers.has(contestId)) {
        onlineUsers.get(contestId).delete(userId);
        if (onlineUsers.get(contestId).size === 0) {
          onlineUsers.delete(contestId);
        }
      }

      // Remove from socket map
      socketMap.delete(socket.id);

      // Log activity
      await ActivityLog.create({
        contest: contestId,
        user: userId,
        type: 'leave',
        message: `${socket.user.displayName} left the contest`,
      });

      // Notify contest room
      io.to(`contest:${contestId}`).emit('participant_left', {
        userId,
        username: socket.user.username,
        onlineCount: getOnlineCount(contestId),
      });

      // Notify admin
      io.to(`contest:${contestId}:admin`).emit('admin_activity', {
        type: 'leave',
        userId,
        username: socket.user.username,
        message: `${socket.user.displayName} left the contest`,
        timestamp: new Date().toISOString(),
      });

      io.to(`contest:${contestId}:admin`).emit('admin_live_count', {
        online: getOnlineCount(contestId),
        onlineUsers: getOnlineUserIds(contestId),
      });

      console.log(`👤 ${socket.user.username} left contest ${contestId}`);
    } catch (error) {
      console.error('Error in leave_contest:', error.message);
    }
  });

  // ===== HEARTBEAT (keep-alive) =====
  socket.on('heartbeat', (data) => {
    const { contestId } = data;

    // Update last seen
    if (contestId && onlineUsers.has(contestId)) {
      onlineUsers.get(contestId).set(socket.userId, socket.id);
    }

    socket.emit('heartbeat_ack', {
      timestamp: new Date().toISOString(),
    });
  });

  // ===== REQUEST TIMER SYNC =====
  socket.on('request_timer_sync', async (data) => {
    try {
      const { contestId } = data;

      const contest = await Contest.findById(contestId);
      if (!contest) return;

      socket.emit('timer_sync', {
        contestId,
        status: contest.updateStatus(),
        startTime: contest.startTime,
        endTime: contest.endTime,
        remainingMs: contest.getTimeRemaining(),
        serverTime: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in timer_sync:', error.message);
    }
  });

  // ===== HANDLE DISCONNECT =====
  socket.on('disconnect', async (reason) => {
    try {
      const mapping = socketMap.get(socket.id);

      if (mapping) {
        const { userId, contestId } = mapping;

        // Remove from online tracking
        if (onlineUsers.has(contestId)) {
          onlineUsers.get(contestId).delete(userId);
          if (onlineUsers.get(contestId).size === 0) {
            onlineUsers.delete(contestId);
          }
        }

        // Remove from socket map
        socketMap.delete(socket.id);

        // Log activity
        await ActivityLog.create({
          contest: contestId,
          user: userId,
          type: 'disconnect',
          message: `${socket.user.displayName} disconnected (${reason})`,
          metadata: { reason },
        });

        // Notify contest room
        io.to(`contest:${contestId}`).emit('participant_left', {
          userId,
          username: socket.user.username,
          onlineCount: getOnlineCount(contestId),
          disconnected: true,
        });

        // Notify admin
        io.to(`contest:${contestId}:admin`).emit('admin_activity', {
          type: 'disconnect',
          userId,
          username: socket.user.username,
          message: `${socket.user.displayName} disconnected (${reason})`,
          timestamp: new Date().toISOString(),
        });

        io.to(`contest:${contestId}:admin`).emit('admin_live_count', {
          online: getOnlineCount(contestId),
          onlineUsers: getOnlineUserIds(contestId),
        });

        console.log(`🔌 ${socket.user.username} disconnected from contest ${contestId} (${reason})`);
      }
    } catch (error) {
      console.error('Error handling disconnect:', error.message);
    }
  });
};

module.exports = {
  setupContestRoom,
  getOnlineCount,
  getOnlineUserIds,
  isUserOnline,
  onlineUsers,
  socketMap,
};